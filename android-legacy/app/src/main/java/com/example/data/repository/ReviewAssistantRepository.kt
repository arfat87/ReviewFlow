package com.example.data.repository

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color as AndroidColor
import androidx.room.Room
import com.example.data.local.dao.AppDatabase
import com.example.data.local.entity.AuditLogEntity
import com.example.data.local.entity.BusinessEntity
import com.example.data.local.entity.BusinessSettingsEntity
import com.example.data.local.entity.QrCampaignEntity
import com.example.data.local.entity.QrScanEntity
import com.example.data.local.entity.ReviewQuestionEntity
import com.example.data.local.entity.ReviewResponseEntity
import com.example.data.local.entity.ReviewSessionEntity
import com.example.data.local.entity.UserProfileEntity
import com.example.data.remote.GeminiReviewService
import com.example.data.remote.ReviewGenerationResult
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import com.squareup.moshi.Moshi
import com.squareup.moshi.Types
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.firstOrNull
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.UUID

class ReviewAssistantRepository(private val context: Context) {

    private val db: AppDatabase = Room.databaseBuilder(
        context.applicationContext,
        AppDatabase::class.java,
        "ai_review_assistant.db"
    ).fallbackToDestructiveMigration().build()

    private val businessDao = db.businessDao()
    private val settingsDao = db.businessSettingsDao()
    private val questionDao = db.reviewQuestionDao()
    private val campaignDao = db.qrCampaignDao()
    private val sessionDao = db.reviewSessionDao()
    private val responseDao = db.reviewResponseDao()
    private val scanDao = db.qrScanDao()
    private val auditDao = db.auditLogDao()
    private val profileDao = db.userProfileDao()

    private val moshi = Moshi.Builder().addLast(KotlinJsonAdapterFactory()).build()
    private val listStringType = Types.newParameterizedType(List::class.java, String::class.java)
    private val stringListAdapter = moshi.adapter<List<String>>(listStringType)

    init {
        CoroutineScope(Dispatchers.IO).launch {
            seedInitialDataIfNeeded()
        }
    }

    // Business Queries & Mutators
    fun getAllBusinesses(): Flow<List<BusinessEntity>> = businessDao.getAllBusinesses()

    fun getBusinessById(id: String): Flow<BusinessEntity?> = businessDao.getBusinessById(id)

    fun getBusinessBySlug(slug: String): Flow<BusinessEntity?> = businessDao.getBusinessBySlug(slug)

    suspend fun findBusinessById(id: String): BusinessEntity? = businessDao.findBusinessById(id)

    suspend fun findBusinessBySlug(slug: String): BusinessEntity? = businessDao.findBusinessBySlug(slug)

    suspend fun createBusiness(
        name: String,
        category: String,
        description: String,
        address: String,
        city: String,
        phone: String,
        websiteUrl: String,
        googleReviewUrl: String,
        primaryColorHex: String = "#4F46E5",
        secondaryColorHex: String = "#F59E0B"
    ): BusinessEntity = withContext(Dispatchers.IO) {
        val businessId = UUID.randomUUID().toString()
        val baseSlug = slugify(name)
        var slug = baseSlug
        var counter = 2
        while (businessDao.findBusinessBySlug(slug) != null) {
            slug = "$baseSlug-$counter"
            counter++
        }

        val business = BusinessEntity(
            id = businessId,
            ownerId = "owner-default",
            name = name,
            slug = slug,
            category = category,
            description = description,
            address = address,
            city = city,
            phone = phone,
            websiteUrl = websiteUrl,
            googleReviewUrl = googleReviewUrl,
            primaryColorHex = primaryColorHex,
            secondaryColorHex = secondaryColorHex,
            isActive = true
        )
        businessDao.insert(business)

        // Create default settings
        val settings = BusinessSettingsEntity(
            id = UUID.randomUUID().toString(),
            businessId = businessId,
            defaultLanguage = "en",
            defaultReviewTone = "natural",
            reviewLength = "medium",
            allowRegenerate = true,
            allowCustomerEdit = true,
            showLogo = true,
            showBusinessDescription = true,
            showGoogleButton = true,
            showCopyButton = true,
            showQuestions = true,
            customWelcomeMessage = "Welcome to ${business.name}! Share your genuine experience with us.",
            customThankYouMessage = "Thank you for sharing your thoughts! We truly appreciate your feedback."
        )
        settingsDao.insertOrUpdate(settings)

        // Seed default category questions
        seedQuestionsForCategory(businessId, category)

        // Seed initial campaigns
        val mainCampaign = QrCampaignEntity(
            id = UUID.randomUUID().toString(),
            businessId = businessId,
            name = "Main Counter QR",
            slug = "main",
            destinationType = "review_assistant"
        )
        val tableCampaign = QrCampaignEntity(
            id = UUID.randomUUID().toString(),
            businessId = businessId,
            name = "Table QR",
            slug = "table",
            destinationType = "review_assistant"
        )
        val billCampaign = QrCampaignEntity(
            id = UUID.randomUUID().toString(),
            businessId = businessId,
            name = "Bill QR",
            slug = "bill",
            destinationType = "review_assistant"
        )
        campaignDao.insert(mainCampaign)
        campaignDao.insert(tableCampaign)
        campaignDao.insert(billCampaign)

        auditDao.insert(
            AuditLogEntity(
                id = UUID.randomUUID().toString(),
                businessId = businessId,
                action = "business_created",
                metadata = "Created business ${business.name} with slug $slug"
            )
        )

        business
    }

    suspend fun updateBusiness(business: BusinessEntity) = withContext(Dispatchers.IO) {
        businessDao.update(business.copy(updatedAt = System.currentTimeMillis()))
        auditDao.insert(
            AuditLogEntity(
                id = UUID.randomUUID().toString(),
                businessId = business.id,
                action = "business_updated",
                metadata = "Updated details for ${business.name}"
            )
        )
    }

    suspend fun deleteBusiness(businessId: String) = withContext(Dispatchers.IO) {
        businessDao.deleteById(businessId)
    }

    // Settings
    fun getSettingsForBusiness(businessId: String): Flow<BusinessSettingsEntity?> =
        settingsDao.getSettingsForBusiness(businessId)

    suspend fun updateSettings(settings: BusinessSettingsEntity) = withContext(Dispatchers.IO) {
        settingsDao.insertOrUpdate(settings.copy(updatedAt = System.currentTimeMillis()))
        auditDao.insert(
            AuditLogEntity(
                id = UUID.randomUUID().toString(),
                businessId = settings.businessId,
                action = "settings_updated",
                metadata = "Tone: ${settings.defaultReviewTone}, Length: ${settings.reviewLength}"
            )
        )
    }

    // Questions
    fun getQuestionsForBusiness(businessId: String): Flow<List<ReviewQuestionEntity>> =
        questionDao.getQuestionsForBusiness(businessId)

    suspend fun getActiveQuestions(businessId: String): List<ReviewQuestionEntity> =
        questionDao.getActiveQuestions(businessId)

    suspend fun addQuestion(
        businessId: String,
        question: String,
        type: String,
        options: List<String>,
        isRequired: Boolean = false,
        displayOrder: Int = 0
    ) = withContext(Dispatchers.IO) {
        val q = ReviewQuestionEntity(
            id = UUID.randomUUID().toString(),
            businessId = businessId,
            question = question,
            questionType = type,
            optionsJson = stringListAdapter.toJson(options),
            isRequired = isRequired,
            isActive = true,
            displayOrder = displayOrder
        )
        questionDao.insertQuestion(q)
    }

    suspend fun updateQuestion(question: ReviewQuestionEntity) = withContext(Dispatchers.IO) {
        questionDao.updateQuestion(question)
    }

    suspend fun deleteQuestion(id: String) = withContext(Dispatchers.IO) {
        questionDao.deleteQuestion(id)
    }

    suspend fun resetQuestionsToCategory(businessId: String, category: String) = withContext(Dispatchers.IO) {
        questionDao.deleteQuestionsForBusiness(businessId)
        seedQuestionsForCategory(businessId, category)
    }

    // QR Campaigns
    fun getCampaignsForBusiness(businessId: String): Flow<List<QrCampaignEntity>> =
        campaignDao.getCampaignsForBusiness(businessId)

    fun getCampaignById(id: String): Flow<QrCampaignEntity?> = campaignDao.getCampaignById(id)

    suspend fun createCampaign(businessId: String, name: String, slug: String) = withContext(Dispatchers.IO) {
        val campaign = QrCampaignEntity(
            id = UUID.randomUUID().toString(),
            businessId = businessId,
            name = name,
            slug = slugify(slug),
            destinationType = "review_assistant"
        )
        campaignDao.insert(campaign)
        auditDao.insert(
            AuditLogEntity(
                id = UUID.randomUUID().toString(),
                businessId = businessId,
                action = "qr_created",
                metadata = "Created QR campaign: $name"
            )
        )
    }

    suspend fun recordQrScan(businessId: String, campaignId: String, deviceType: String = "Mobile Android") =
        withContext(Dispatchers.IO) {
            campaignDao.incrementScanCount(campaignId)
            val scan = QrScanEntity(
                id = UUID.randomUUID().toString(),
                qrCampaignId = campaignId,
                businessId = businessId,
                deviceType = deviceType
            )
            scanDao.insert(scan)
        }

    // Customer Session Flow
    suspend fun startReviewSession(
        businessId: String,
        qrCampaignId: String? = null,
        language: String = "en",
        tone: String = "natural"
    ): ReviewSessionEntity = withContext(Dispatchers.IO) {
        val session = ReviewSessionEntity(
            id = UUID.randomUUID().toString(),
            businessId = businessId,
            qrCampaignId = qrCampaignId,
            sessionToken = UUID.randomUUID().toString(),
            language = language,
            tone = tone,
            status = "started"
        )
        sessionDao.insert(session)
        session
    }

    suspend fun saveCustomerResponses(
        sessionId: String,
        responses: Map<ReviewQuestionEntity, String>
    ) = withContext(Dispatchers.IO) {
        val list = responses.map { (q, ans) ->
            ReviewResponseEntity(
                id = UUID.randomUUID().toString(),
                sessionId = sessionId,
                questionId = q.id,
                questionText = q.question,
                responseText = ans
            )
        }
        responseDao.insertResponses(list)
        val session = sessionDao.findSessionById(sessionId)
        if (session != null) {
            sessionDao.update(session.copy(status = "questions_completed"))
        }
    }

    suspend fun generateReviewForSession(
        sessionId: String,
        business: BusinessEntity,
        settings: BusinessSettingsEntity,
        customerAnswers: Map<String, String>,
        isRegeneration: Boolean = false
    ): ReviewGenerationResult = withContext(Dispatchers.IO) {
        val session = sessionDao.findSessionById(sessionId)
        val currentGenCount = (session?.generationCount ?: 0) + 1

        val result = GeminiReviewService.generateReview(
            businessName = business.name,
            businessCategory = business.category,
            language = session?.language ?: settings.defaultLanguage,
            tone = session?.tone ?: settings.defaultReviewTone,
            length = settings.reviewLength,
            customerAnswers = customerAnswers,
            generationNumber = currentGenCount
        )

        if (session != null) {
            val updated = session.copy(
                generatedReview = result.review,
                customerEditedReview = result.review,
                factsUsedJson = stringListAdapter.toJson(result.factsUsed),
                generationCount = currentGenCount,
                status = "review_generated"
            )
            sessionDao.update(updated)
        }

        result
    }

    suspend fun updateCustomerEditedReview(sessionId: String, editedReview: String) =
        withContext(Dispatchers.IO) {
            val session = sessionDao.findSessionById(sessionId)
            if (session != null) {
                sessionDao.update(session.copy(customerEditedReview = editedReview))
            }
        }

    suspend fun markReviewCopied(sessionId: String) = withContext(Dispatchers.IO) {
        val session = sessionDao.findSessionById(sessionId)
        if (session != null) {
            sessionDao.update(
                session.copy(
                    copiedAt = System.currentTimeMillis(),
                    status = "copied"
                )
            )
        }
    }

    suspend fun markGoogleReviewClicked(sessionId: String) = withContext(Dispatchers.IO) {
        val session = sessionDao.findSessionById(sessionId)
        if (session != null) {
            sessionDao.update(
                session.copy(
                    googleClickedAt = System.currentTimeMillis(),
                    completedAt = System.currentTimeMillis(),
                    status = "google_opened"
                )
            )
        }
    }

    // Analytics & History
    fun getSessionsForBusiness(businessId: String): Flow<List<ReviewSessionEntity>> =
        sessionDao.getSessionsForBusiness(businessId)

    fun getScansForBusiness(businessId: String): Flow<List<QrScanEntity>> =
        scanDao.getScansForBusiness(businessId)

    fun getAuditLogsForBusiness(businessId: String): Flow<List<AuditLogEntity>> =
        auditDao.getLogsForBusiness(businessId)

    // QR Code Bitmap Generation
    fun generateQrBitmap(
        content: String,
        size: Int = 512,
        fgColor: Int = AndroidColor.BLACK,
        bgColor: Int = AndroidColor.WHITE
    ): Bitmap {
        val hints = HashMap<EncodeHintType, Any>()
        hints[EncodeHintType.CHARACTER_SET] = "UTF-8"
        hints[EncodeHintType.MARGIN] = 1
        val bitMatrix = QRCodeWriter().encode(content, BarcodeFormat.QR_CODE, size, size, hints)
        val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        for (x in 0 until size) {
            for (y in 0 until size) {
                bitmap.setPixel(x, y, if (bitMatrix[x, y]) fgColor else bgColor)
            }
        }
        return bitmap
    }

    fun parseOptionsJson(json: String): List<String> {
        return try {
            stringListAdapter.fromJson(json) ?: emptyList()
        } catch (_: Exception) {
            emptyList()
        }
    }

    private suspend fun seedInitialDataIfNeeded() {
        val existing = businessDao.getAllBusinesses().firstOrNull()
        if (existing.isNullOrEmpty()) {
            val limraId = UUID.randomUUID().toString()
            val limra = BusinessEntity(
                id = limraId,
                ownerId = "owner-1",
                name = "Limra Restaurant",
                slug = "limra-restaurant",
                category = "Restaurant",
                description = "Authentic Mughlai & Biryani delicacies served with hospitality.",
                address = "120 Flavor Street",
                city = "Bangalore",
                state = "Karnataka",
                country = "India",
                phone = "+91 98765 43210",
                websiteUrl = "https://limra-restaurant.example.com",
                googleReviewUrl = "https://maps.google.com/?cid=1029384756",
                primaryColorHex = "#4F46E5",
                secondaryColorHex = "#F59E0B",
                isActive = true
            )
            businessDao.insert(limra)

            val limraSettings = BusinessSettingsEntity(
                id = UUID.randomUUID().toString(),
                businessId = limraId,
                defaultLanguage = "en",
                defaultReviewTone = "natural",
                reviewLength = "medium",
                customWelcomeMessage = "Welcome to Limra Restaurant! Help us know how your meal and visit went.",
                customThankYouMessage = "Thank you for dining with Limra Restaurant! Your feedback means everything to us."
            )
            settingsDao.insertOrUpdate(limraSettings)

            seedQuestionsForCategory(limraId, "Restaurant")

            // Seed campaigns
            val mainQr = QrCampaignEntity(
                id = UUID.randomUUID().toString(),
                businessId = limraId,
                name = "Main Counter QR",
                slug = "main",
                scanCount = 142
            )
            val tableQr = QrCampaignEntity(
                id = UUID.randomUUID().toString(),
                businessId = limraId,
                name = "Table QR",
                slug = "table",
                scanCount = 89
            )
            val billQr = QrCampaignEntity(
                id = UUID.randomUUID().toString(),
                businessId = limraId,
                name = "Bill QR",
                slug = "bill",
                scanCount = 64
            )
            campaignDao.insert(mainQr)
            campaignDao.insert(tableQr)
            campaignDao.insert(billQr)

            // Seed demo historical sessions for immediate rich analytics
            val now = System.currentTimeMillis()
            val sampleSessions = listOf(
                ReviewSessionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = limraId,
                    qrCampaignId = mainQr.id,
                    sessionToken = UUID.randomUUID().toString(),
                    language = "en",
                    tone = "natural",
                    status = "google_opened",
                    generatedReview = "I visited Limra Restaurant and ordered the Chicken Biryani. The food and taste were fantastic, and the staff was friendly. Overall, had an excellent experience.",
                    customerEditedReview = "I visited Limra Restaurant and ordered the Chicken Biryani. The food and taste were fantastic, and the staff was friendly. Overall, had an excellent experience.",
                    factsUsedJson = stringListAdapter.toJson(listOf("Chicken Biryani", "Food & Taste", "Friendly")),
                    generationCount = 1,
                    startedAt = now - 3600000L * 4,
                    completedAt = now - 3600000L * 4 + 45000L,
                    copiedAt = now - 3600000L * 4 + 30000L,
                    googleClickedAt = now - 3600000L * 4 + 40000L
                ),
                ReviewSessionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = limraId,
                    qrCampaignId = tableQr.id,
                    sessionToken = UUID.randomUUID().toString(),
                    language = "en",
                    tone = "friendly",
                    status = "copied",
                    generatedReview = "Stopped by Limra Restaurant today for Mutton Biryani and Mango Lassi. The taste was very good and the seating was clean and comfortable. Service was a little slow during rush hour, but overall enjoyable.",
                    customerEditedReview = "Stopped by Limra Restaurant today for Mutton Biryani and Mango Lassi. The taste was very good and the seating was clean and comfortable. Service was a little slow during rush hour, but overall enjoyable.",
                    factsUsedJson = stringListAdapter.toJson(listOf("Mutton Biryani", "Mango Lassi", "Service slow")),
                    generationCount = 2,
                    startedAt = now - 3600000L * 18,
                    completedAt = now - 3600000L * 18 + 50000L,
                    copiedAt = now - 3600000L * 18 + 48000L
                ),
                ReviewSessionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = limraId,
                    qrCampaignId = billQr.id,
                    sessionToken = UUID.randomUUID().toString(),
                    language = "hinglish",
                    tone = "casual",
                    status = "google_opened",
                    generatedReview = "Limra Restaurant me Chicken Biryani try kiya. Food & Taste kaafi pasand aaya aur staff polite tha. Overall achha experience raha.",
                    customerEditedReview = "Limra Restaurant me Chicken Biryani try kiya. Food & Taste kaafi pasand aaya aur staff polite tha. Overall achha experience raha.",
                    factsUsedJson = stringListAdapter.toJson(listOf("Chicken Biryani", "Polite")),
                    generationCount = 1,
                    startedAt = now - 86400000L * 2,
                    completedAt = now - 86400000L * 2 + 60000L,
                    copiedAt = now - 86400000L * 2 + 40000L,
                    googleClickedAt = now - 86400000L * 2 + 55000L
                )
            )

            for (s in sampleSessions) {
                sessionDao.insert(s)
            }

            auditDao.insert(
                AuditLogEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = limraId,
                    action = "demo_initialized",
                    metadata = "Initialized Limra Restaurant demo business and campaigns."
                )
            )
        }
    }

    private suspend fun seedQuestionsForCategory(businessId: String, category: String) {
        val questions = when (category.lowercase()) {
            "cafe" -> listOf(
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "What did you enjoy most about your visit?",
                    questionType = "multiple_choice",
                    optionsJson = stringListAdapter.toJson(listOf("Coffee & Beverages", "Pastries & Food", "Cozy Ambience", "Free Wi-Fi", "Friendly Baristas")),
                    displayOrder = 1
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "How was your overall experience?",
                    questionType = "single_choice",
                    optionsJson = stringListAdapter.toJson(listOf("Excellent", "Good", "Okay", "Could be better")),
                    displayOrder = 2
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "What did you order?",
                    questionType = "text",
                    optionsJson = "[]",
                    displayOrder = 3
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "How was the atmosphere and seating?",
                    questionType = "single_choice",
                    optionsJson = stringListAdapter.toJson(listOf("Quiet & Relaxing", "Lively & Vibrant", "Clean & Comfortable", "A little crowded")),
                    displayOrder = 4
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "Anything else you'd like to mention?",
                    questionType = "text",
                    optionsJson = "[]",
                    displayOrder = 5
                )
            )
            "hotel" -> listOf(
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "What stood out during your stay?",
                    questionType = "multiple_choice",
                    optionsJson = stringListAdapter.toJson(listOf("Room Cleanliness", "Comfortable Bed", "Helpful Staff", "Breakfast & Dining", "Convenient Location")),
                    displayOrder = 1
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "How was your overall stay?",
                    questionType = "single_choice",
                    optionsJson = stringListAdapter.toJson(listOf("Outstanding", "Pleasant & Relaxing", "Fair", "Needs improvement")),
                    displayOrder = 2
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "Room type or occasion of visit?",
                    questionType = "text",
                    optionsJson = "[]",
                    displayOrder = 3
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "How was the guest service & check-in?",
                    questionType = "single_choice",
                    optionsJson = stringListAdapter.toJson(listOf("Smooth & Courteous", "Helpful & Attentive", "Standard", "Slow check-in")),
                    displayOrder = 4
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "Any additional feedback or highlights?",
                    questionType = "text",
                    optionsJson = "[]",
                    displayOrder = 5
                )
            )
            "salon", "spa" -> listOf(
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "What did you appreciate most?",
                    questionType = "multiple_choice",
                    optionsJson = stringListAdapter.toJson(listOf("Great Results", "Skilled Stylist / Therapist", "Cleanliness & Hygiene", "Relaxing Vibe", "Punctual Service")),
                    displayOrder = 1
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "How was your overall experience?",
                    questionType = "single_choice",
                    optionsJson = stringListAdapter.toJson(listOf("Excellent", "Good", "Okay", "Could be better")),
                    displayOrder = 2
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "What service or treatment did you receive?",
                    questionType = "text",
                    optionsJson = "[]",
                    displayOrder = 3
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "How was the staff attention and care?",
                    questionType = "single_choice",
                    optionsJson = stringListAdapter.toJson(listOf("Very attentive & gentle", "Professional", "Average", "Felt a bit rushed")),
                    displayOrder = 4
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "Anything else you'd like to share?",
                    questionType = "text",
                    optionsJson = "[]",
                    displayOrder = 5
                )
            )
            else -> listOf(
                // Restaurant / General default
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "What did you enjoy most?",
                    questionType = "multiple_choice",
                    optionsJson = stringListAdapter.toJson(listOf("Food & Taste", "Friendly Service", "Clean & Cozy Ambience", "Value for Money", "Quick Service")),
                    displayOrder = 1
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "How was your overall experience?",
                    questionType = "single_choice",
                    optionsJson = stringListAdapter.toJson(listOf("Excellent", "Good", "Okay", "Could be better")),
                    displayOrder = 2
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "What did you order or purchase?",
                    questionType = "text",
                    optionsJson = "[]",
                    displayOrder = 3
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "How was the service and staff?",
                    questionType = "single_choice",
                    optionsJson = stringListAdapter.toJson(listOf("Very friendly & attentive", "Polite and helpful", "Average", "A little slow", "Needs improvement")),
                    displayOrder = 4
                ),
                ReviewQuestionEntity(
                    id = UUID.randomUUID().toString(),
                    businessId = businessId,
                    question = "Anything else you'd like to mention?",
                    questionType = "text",
                    optionsJson = "[]",
                    displayOrder = 5
                )
            )
        }
        questionDao.insertQuestions(questions)
    }

    private fun slugify(input: String): String {
        return input.lowercase()
            .trim()
            .replace(Regex("[^a-z0-9\\s-]"), "")
            .replace(Regex("\\s+"), "-")
            .ifEmpty { "business-${UUID.randomUUID().toString().take(6)}" }
    }
}
