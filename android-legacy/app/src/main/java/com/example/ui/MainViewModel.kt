package com.example.ui

import android.app.Application
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.widget.Toast
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.local.entity.AuditLogEntity
import com.example.data.local.entity.BusinessEntity
import com.example.data.local.entity.BusinessSettingsEntity
import com.example.data.local.entity.QrCampaignEntity
import com.example.data.local.entity.QrScanEntity
import com.example.data.local.entity.ReviewQuestionEntity
import com.example.data.local.entity.ReviewSessionEntity
import com.example.data.remote.ReviewGenerationResult
import com.example.data.repository.ReviewAssistantRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

enum class AnalyticsDateFilter(val label: String, val days: Int) {
    TODAY("Today", 1),
    DAYS_7("Last 7 Days", 7),
    DAYS_30("Last 30 Days", 30),
    DAYS_90("Last 90 Days", 90),
    ALL_TIME("All Time", 3650)
}

data class AnalyticsSummary(
    val totalScans: Int = 0,
    val totalSessions: Int = 0,
    val reviewsGenerated: Int = 0,
    val reviewsCopied: Int = 0,
    val googleClicks: Int = 0,
    val completionRate: Float = 0f
)

class MainViewModel(application: Application) : AndroidViewModel(application) {

    val repository = ReviewAssistantRepository(application)

    val businesses: StateFlow<List<BusinessEntity>> = repository.getAllBusinesses()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    private val _selectedBusinessId = MutableStateFlow<String?>(null)
    val selectedBusinessId: StateFlow<String?> = _selectedBusinessId.asStateFlow()

    private val _selectedBusiness = MutableStateFlow<BusinessEntity?>(null)
    val selectedBusiness: StateFlow<BusinessEntity?> = _selectedBusiness.asStateFlow()

    private val _selectedSettings = MutableStateFlow<BusinessSettingsEntity?>(null)
    val selectedSettings: StateFlow<BusinessSettingsEntity?> = _selectedSettings.asStateFlow()

    private val _questions = MutableStateFlow<List<ReviewQuestionEntity>>(emptyList())
    val questions: StateFlow<List<ReviewQuestionEntity>> = _questions.asStateFlow()

    private val _campaigns = MutableStateFlow<List<QrCampaignEntity>>(emptyList())
    val campaigns: StateFlow<List<QrCampaignEntity>> = _campaigns.asStateFlow()

    private val _sessions = MutableStateFlow<List<ReviewSessionEntity>>(emptyList())
    val sessions: StateFlow<List<ReviewSessionEntity>> = _sessions.asStateFlow()

    private val _scans = MutableStateFlow<List<QrScanEntity>>(emptyList())
    val scans: StateFlow<List<QrScanEntity>> = _scans.asStateFlow()

    private val _auditLogs = MutableStateFlow<List<AuditLogEntity>>(emptyList())
    val auditLogs: StateFlow<List<AuditLogEntity>> = _auditLogs.asStateFlow()

    // Analytics filter
    private val _dateFilter = MutableStateFlow(AnalyticsDateFilter.DAYS_7)
    val dateFilter: StateFlow<AnalyticsDateFilter> = _dateFilter.asStateFlow()

    // Customer Session state
    private val _customerBusiness = MutableStateFlow<BusinessEntity?>(null)
    val customerBusiness: StateFlow<BusinessEntity?> = _customerBusiness.asStateFlow()

    private val _customerSettings = MutableStateFlow<BusinessSettingsEntity?>(null)
    val customerSettings: StateFlow<BusinessSettingsEntity?> = _customerSettings.asStateFlow()

    private val _customerQuestions = MutableStateFlow<List<ReviewQuestionEntity>>(emptyList())
    val customerQuestions: StateFlow<List<ReviewQuestionEntity>> = _customerQuestions.asStateFlow()

    private val _customerSession = MutableStateFlow<ReviewSessionEntity?>(null)
    val customerSession: StateFlow<ReviewSessionEntity?> = _customerSession.asStateFlow()

    private val _customerAnswers = MutableStateFlow<Map<String, String>>(emptyMap())
    val customerAnswers: StateFlow<Map<String, String>> = _customerAnswers.asStateFlow()

    private val _isGeneratingReview = MutableStateFlow(false)
    val isGeneratingReview: StateFlow<Boolean> = _isGeneratingReview.asStateFlow()

    private val _customerGeneratedReview = MutableStateFlow("")
    val customerGeneratedReview: StateFlow<String> = _customerGeneratedReview.asStateFlow()

    private val _customerEditedReview = MutableStateFlow("")
    val customerEditedReview: StateFlow<String> = _customerEditedReview.asStateFlow()

    private val _customerFactsUsed = MutableStateFlow<List<String>>(emptyList())
    val customerFactsUsed: StateFlow<List<String>> = _customerFactsUsed.asStateFlow()

    private val _customerGenerationCount = MutableStateFlow(0)
    val customerGenerationCount: StateFlow<Int> = _customerGenerationCount.asStateFlow()

    private val _isLiveAi = MutableStateFlow(false)
    val isLiveAi: StateFlow<Boolean> = _isLiveAi.asStateFlow()

    private val _errorMessage = MutableStateFlow<String?>(null)
    val errorMessage: StateFlow<String?> = _errorMessage.asStateFlow()

    init {
        // Auto select first business when available
        viewModelScope.launch {
            businesses.collectLatest { list ->
                if (list.isNotEmpty() && _selectedBusinessId.value == null) {
                    selectBusiness(list.first().id)
                }
            }
        }
    }

    fun selectBusiness(businessId: String) {
        _selectedBusinessId.value = businessId
        viewModelScope.launch {
            repository.getBusinessById(businessId).collectLatest { b ->
                _selectedBusiness.value = b
            }
        }
        viewModelScope.launch {
            repository.getSettingsForBusiness(businessId).collectLatest { s ->
                _selectedSettings.value = s
            }
        }
        viewModelScope.launch {
            repository.getQuestionsForBusiness(businessId).collectLatest { q ->
                _questions.value = q
            }
        }
        viewModelScope.launch {
            repository.getCampaignsForBusiness(businessId).collectLatest { c ->
                _campaigns.value = c
            }
        }
        viewModelScope.launch {
            repository.getSessionsForBusiness(businessId).collectLatest { s ->
                _sessions.value = s
            }
        }
        viewModelScope.launch {
            repository.getScansForBusiness(businessId).collectLatest { sc ->
                _scans.value = sc
            }
        }
        viewModelScope.launch {
            repository.getAuditLogsForBusiness(businessId).collectLatest { al ->
                _auditLogs.value = al
            }
        }
    }

    fun setDateFilter(filter: AnalyticsDateFilter) {
        _dateFilter.value = filter
    }

    fun computeAnalytics(filter: AnalyticsDateFilter): AnalyticsSummary {
        val now = System.currentTimeMillis()
        val cutoff = now - (filter.days.toLong() * 86400000L)
        val filteredSessions = _sessions.value.filter { it.createdAt >= cutoff }
        val filteredScans = _scans.value.filter { it.createdAt >= cutoff }
        val totalScans = filteredScans.size + _campaigns.value.sumOf { it.scanCount }
        val totalSessions = filteredSessions.size
        val generated = filteredSessions.count { it.generatedReview != null }
        val copied = filteredSessions.count { it.copiedAt != null }
        val googleClicks = filteredSessions.count { it.googleClickedAt != null }
        val rate = if (totalSessions > 0) (googleClicks.toFloat() / totalSessions.toFloat()) * 100f else 0f

        return AnalyticsSummary(
            totalScans = totalScans.coerceAtLeast(totalSessions),
            totalSessions = totalSessions,
            reviewsGenerated = generated,
            reviewsCopied = copied,
            googleClicks = googleClicks,
            completionRate = rate
        )
    }

    fun createBusiness(
        name: String,
        category: String,
        description: String,
        address: String,
        city: String,
        phone: String,
        websiteUrl: String,
        googleReviewUrl: String,
        primaryColorHex: String = "#4F46E5",
        onCreated: (BusinessEntity) -> Unit
    ) {
        viewModelScope.launch {
            val b = repository.createBusiness(
                name = name,
                category = category,
                description = description,
                address = address,
                city = city,
                phone = phone,
                websiteUrl = websiteUrl,
                googleReviewUrl = googleReviewUrl,
                primaryColorHex = primaryColorHex
            )
            selectBusiness(b.id)
            onCreated(b)
        }
    }

    fun updateBusiness(business: BusinessEntity) {
        viewModelScope.launch {
            repository.updateBusiness(business)
        }
    }

    fun updateSettings(settings: BusinessSettingsEntity) {
        viewModelScope.launch {
            repository.updateSettings(settings)
        }
    }

    fun addQuestion(
        businessId: String,
        question: String,
        type: String,
        options: List<String>,
        isRequired: Boolean
    ) {
        viewModelScope.launch {
            val order = _questions.value.size + 1
            repository.addQuestion(businessId, question, type, options, isRequired, order)
        }
    }

    fun updateQuestion(question: ReviewQuestionEntity) {
        viewModelScope.launch {
            repository.updateQuestion(question)
        }
    }

    fun deleteQuestion(id: String) {
        viewModelScope.launch {
            repository.deleteQuestion(id)
        }
    }

    fun resetQuestionsToCategory(businessId: String, category: String) {
        viewModelScope.launch {
            repository.resetQuestionsToCategory(businessId, category)
        }
    }

    fun createCampaign(businessId: String, name: String, slug: String) {
        viewModelScope.launch {
            repository.createCampaign(businessId, name, slug)
        }
    }

    fun generateQrBitmap(
        urlOrText: String,
        size: Int = 512,
        fgColor: Int = android.graphics.Color.BLACK,
        bgColor: Int = android.graphics.Color.WHITE
    ): Bitmap {
        return repository.generateQrBitmap(urlOrText, size, fgColor, bgColor)
    }

    // Customer Mode Setup
    fun prepareCustomerSession(businessId: String, campaignId: String? = null, onReady: () -> Unit) {
        viewModelScope.launch {
            val business = repository.findBusinessById(businessId)
            val settings = repository.getSettingsForBusiness(businessId).stateIn(viewModelScope).value
                ?: BusinessSettingsEntity(id = "tmp", businessId = businessId)
            val activeQuestions = repository.getActiveQuestions(businessId)

            _customerBusiness.value = business
            _customerSettings.value = settings
            _customerQuestions.value = activeQuestions
            _customerAnswers.value = emptyMap()
            _customerGeneratedReview.value = ""
            _customerEditedReview.value = ""
            _customerGenerationCount.value = 0
            _customerFactsUsed.value = emptyList()
            _errorMessage.value = null

            // Record QR Scan
            if (campaignId != null) {
                repository.recordQrScan(businessId, campaignId)
            }

            // Start Session
            val session = repository.startReviewSession(
                businessId = businessId,
                qrCampaignId = campaignId,
                language = settings.defaultLanguage,
                tone = settings.defaultReviewTone
            )
            _customerSession.value = session
            onReady()
        }
    }

    fun updateCustomerAnswer(question: String, answer: String) {
        val current = _customerAnswers.value.toMutableMap()
        current[question] = answer
        _customerAnswers.value = current
    }

    fun generateCustomerReview() {
        val session = _customerSession.value ?: return
        val business = _customerBusiness.value ?: return
        val settings = _customerSettings.value ?: return

        if (_customerGenerationCount.value >= 3) {
            _errorMessage.value = "You've reached the review generation limit (3) for this session."
            return
        }

        viewModelScope.launch {
            _isGeneratingReview.value = true
            _errorMessage.value = null
            try {
                val result = repository.generateReviewForSession(
                    sessionId = session.id,
                    business = business,
                    settings = settings,
                    customerAnswers = _customerAnswers.value,
                    isRegeneration = _customerGenerationCount.value > 0
                )
                _customerGeneratedReview.value = result.review
                _customerEditedReview.value = result.review
                _customerFactsUsed.value = result.factsUsed
                _customerGenerationCount.value = _customerGenerationCount.value + 1
                _isLiveAi.value = result.isLiveAi
            } catch (e: Exception) {
                _errorMessage.value = "Something went wrong while creating your review. Please try again."
            } finally {
                _isGeneratingReview.value = false
            }
        }
    }

    fun updateCustomerEditedReview(text: String) {
        _customerEditedReview.value = text
        val session = _customerSession.value ?: return
        viewModelScope.launch {
            repository.updateCustomerEditedReview(session.id, text)
        }
    }

    fun copyCustomerReview(context: Context) {
        val text = _customerEditedReview.value.ifBlank { _customerGeneratedReview.value }
        if (text.isBlank()) return

        val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        val clip = ClipData.newPlainText("Review Draft", text)
        clipboard.setPrimaryClip(clip)

        val session = _customerSession.value
        if (session != null) {
            viewModelScope.launch {
                repository.markReviewCopied(session.id)
            }
        }
        Toast.makeText(context, "Review copied to clipboard!", Toast.LENGTH_SHORT).show()
    }

    fun openGoogleReview(context: Context) {
        val session = _customerSession.value
        if (session != null) {
            viewModelScope.launch {
                repository.markGoogleReviewClicked(session.id)
            }
        }

        val business = _customerBusiness.value
        val url = business?.googleReviewUrl?.trim()
        if (!url.isNullOrBlank()) {
            try {
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK
                context.startActivity(intent)
            } catch (e: Exception) {
                Toast.makeText(context, "Could not open Google Review link", Toast.LENGTH_SHORT).show()
            }
        } else {
            Toast.makeText(context, "No Google Review URL configured for this business", Toast.LENGTH_SHORT).show()
        }
    }

    fun shareQrCard(context: Context, business: BusinessEntity, campaign: QrCampaignEntity) {
        val url = "https://reviewassistant.app/r/${business.slug}/${campaign.slug}"
        val sendIntent: Intent = Intent().apply {
            action = Intent.ACTION_SEND
            putExtra(Intent.EXTRA_TEXT, "Scan to share your experience with ${business.name}: $url")
            type = "text/plain"
        }
        val shareIntent = Intent.createChooser(sendIntent, "Share Review QR")
        shareIntent.flags = Intent.FLAG_ACTIVITY_NEW_TASK
        context.startActivity(shareIntent)
    }
}
