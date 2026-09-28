package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.OpenInNew
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.RestartAlt
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.local.entity.BusinessEntity
import com.example.data.local.entity.BusinessSettingsEntity
import com.example.data.local.entity.ReviewQuestionEntity
import com.example.ui.MainViewModel
import com.example.ui.theme.AmberAccent
import com.example.ui.theme.EmeraldSuccess
import com.example.ui.theme.IndigoPrimary
import com.example.ui.theme.Slate100
import com.example.ui.theme.Slate500
import com.example.ui.theme.Slate700
import com.example.ui.theme.Slate900

enum class CustomerScreenStep {
    WELCOME,
    QUESTIONS,
    GENERATING,
    REVIEW_EDITOR,
    SUCCESS_THANK_YOU
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CustomerReviewScreen(
    viewModel: MainViewModel,
    onExit: () -> Unit
) {
    val context = LocalContext.current
    val business by viewModel.customerBusiness.collectAsState()
    val settings by viewModel.customerSettings.collectAsState()
    val questions by viewModel.customerQuestions.collectAsState()
    val answers by viewModel.customerAnswers.collectAsState()
    val isGenerating by viewModel.isGeneratingReview.collectAsState()
    val generatedReview by viewModel.customerGeneratedReview.collectAsState()
    val editedReview by viewModel.customerEditedReview.collectAsState()
    val factsUsed by viewModel.customerFactsUsed.collectAsState()
    val generationCount by viewModel.customerGenerationCount.collectAsState()
    val isLiveAi by viewModel.isLiveAi.collectAsState()
    val error by viewModel.errorMessage.collectAsState()

    var currentStep by remember { mutableStateOf(CustomerScreenStep.WELCOME) }
    var currentQuestionIndex by remember { mutableIntStateOf(0) }
    var selectedLanguage by remember { mutableStateOf("English") }
    var selectedTone by remember { mutableStateOf("natural") }
    var showGoogleConfirmationDialog by remember { mutableStateOf(false) }

    // Synchronize generating state
    if (isGenerating && currentStep != CustomerScreenStep.GENERATING) {
        currentStep = CustomerScreenStep.GENERATING
    } else if (!isGenerating && currentStep == CustomerScreenStep.GENERATING && generatedReview.isNotBlank()) {
        currentStep = CustomerScreenStep.REVIEW_EDITOR
    }

    BackHandler {
        when (currentStep) {
            CustomerScreenStep.WELCOME -> onExit()
            CustomerScreenStep.QUESTIONS -> {
                if (currentQuestionIndex > 0) {
                    currentQuestionIndex--
                } else {
                    currentStep = CustomerScreenStep.WELCOME
                }
            }
            CustomerScreenStep.GENERATING -> { /* wait */ }
            CustomerScreenStep.REVIEW_EDITOR -> {
                currentStep = CustomerScreenStep.QUESTIONS
            }
            CustomerScreenStep.SUCCESS_THANK_YOU -> onExit()
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Surface(
                            shape = CircleShape,
                            color = IndigoPrimary.copy(alpha = 0.15f),
                            modifier = Modifier.size(36.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Text(
                                    text = (business?.name?.take(1) ?: "R").uppercase(),
                                    fontWeight = FontWeight.Bold,
                                    color = IndigoPrimary,
                                    fontSize = 16.sp
                                )
                            }
                        }
                        Spacer(modifier = Modifier.width(10.dp))
                        Column {
                            Text(
                                text = business?.name ?: "Business Review",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1
                            )
                            Text(
                                text = "Genuine Review Assistant",
                                style = MaterialTheme.typography.bodySmall,
                                color = Slate500
                            )
                        }
                    }
                },
                navigationIcon = {
                    IconButton(onClick = {
                        if (currentStep == CustomerScreenStep.WELCOME || currentStep == CustomerScreenStep.SUCCESS_THANK_YOU) {
                            onExit()
                        } else if (currentStep == CustomerScreenStep.QUESTIONS && currentQuestionIndex > 0) {
                            currentQuestionIndex--
                        } else if (currentStep == CustomerScreenStep.REVIEW_EDITOR) {
                            currentStep = CustomerScreenStep.QUESTIONS
                        } else {
                            currentStep = CustomerScreenStep.WELCOME
                        }
                    }) {
                        Icon(
                            imageVector = if (currentStep == CustomerScreenStep.WELCOME) Icons.Default.Close else Icons.AutoMirrored.Filled.ArrowBack,
                            contentDescription = "Back"
                        )
                    }
                },
                actions = {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = MaterialTheme.colorScheme.surfaceVariant,
                        modifier = Modifier.padding(end = 12.dp)
                    ) {
                        Text(
                            text = business?.category ?: "Restaurant",
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.SemiBold,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.surface
                )
            )
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .background(MaterialTheme.colorScheme.background)
        ) {
            when (currentStep) {
                CustomerScreenStep.WELCOME -> {
                    CustomerWelcomeStep(
                        business = business,
                        settings = settings,
                        selectedLanguage = selectedLanguage,
                        onLanguageChange = { selectedLanguage = it },
                        selectedTone = selectedTone,
                        onToneChange = { selectedTone = it },
                        onStart = {
                            if (questions.isNotEmpty()) {
                                currentQuestionIndex = 0
                                currentStep = CustomerScreenStep.QUESTIONS
                            } else {
                                viewModel.generateCustomerReview()
                            }
                        }
                    )
                }

                CustomerScreenStep.QUESTIONS -> {
                    if (questions.isNotEmpty()) {
                        val activeQ = questions[currentQuestionIndex.coerceIn(0, questions.size - 1)]
                        CustomerQuestionStep(
                            question = activeQ,
                            currentIndex = currentQuestionIndex,
                            totalQuestions = questions.size,
                            currentAnswer = answers[activeQ.question] ?: "",
                            onAnswerChanged = { ans ->
                                viewModel.updateCustomerAnswer(activeQ.question, ans)
                            },
                            onNext = {
                                if (currentQuestionIndex < questions.size - 1) {
                                    currentQuestionIndex++
                                } else {
                                    viewModel.generateCustomerReview()
                                }
                            },
                            onPrevious = {
                                if (currentQuestionIndex > 0) {
                                    currentQuestionIndex--
                                } else {
                                    currentStep = CustomerScreenStep.WELCOME
                                }
                            }
                        )
                    } else {
                        CustomerWelcomeStep(
                            business = business,
                            settings = settings,
                            selectedLanguage = selectedLanguage,
                            onLanguageChange = { selectedLanguage = it },
                            selectedTone = selectedTone,
                            onToneChange = { selectedTone = it },
                            onStart = { viewModel.generateCustomerReview() }
                        )
                    }
                }

                CustomerScreenStep.GENERATING -> {
                    CustomerGeneratingStep()
                }

                CustomerScreenStep.REVIEW_EDITOR -> {
                    CustomerReviewEditorStep(
                        business = business,
                        reviewText = editedReview.ifBlank { generatedReview },
                        factsUsed = factsUsed,
                        generationCount = generationCount,
                        maxGenerations = 3,
                        isLiveAi = isLiveAi,
                        error = error,
                        onReviewChange = { viewModel.updateCustomerEditedReview(it) },
                        onRegenerate = { viewModel.generateCustomerReview() },
                        onCopy = { viewModel.copyCustomerReview(context) },
                        onOpenGoogle = { showGoogleConfirmationDialog = true },
                        onStartOver = {
                            currentStep = CustomerScreenStep.WELCOME
                        }
                    )
                }

                CustomerScreenStep.SUCCESS_THANK_YOU -> {
                    CustomerSuccessStep(
                        business = business,
                        settings = settings,
                        onFinish = onExit
                    )
                }
            }

            // Google Review Confirmation Modal (Section 78 & Rule 1 / Rule 8: customer retains full control)
            if (showGoogleConfirmationDialog) {
                AlertDialog(
                    onDismissRequest = { showGoogleConfirmationDialog = false },
                    title = {
                        Text("Continue to Google Review", fontWeight = FontWeight.Bold)
                    },
                    text = {
                        Column {
                            Text(
                                "Your review draft has been copied to your clipboard.",
                                style = MaterialTheme.typography.bodyMedium
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(
                                "Google Reviews opens in your browser. You can paste the text and make any final edits before submitting.",
                                style = MaterialTheme.typography.bodySmall,
                                color = Slate500
                            )
                        }
                    },
                    confirmButton = {
                        Button(
                            onClick = {
                                showGoogleConfirmationDialog = false
                                viewModel.openGoogleReview(context)
                                currentStep = CustomerScreenStep.SUCCESS_THANK_YOU
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary)
                        ) {
                            Icon(Icons.Default.OpenInNew, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Open Google Page")
                        }
                    },
                    dismissButton = {
                        TextButton(onClick = { showGoogleConfirmationDialog = false }) {
                            Text("Cancel")
                        }
                    }
                )
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CustomerWelcomeStep(
    business: BusinessEntity?,
    settings: BusinessSettingsEntity?,
    selectedLanguage: String,
    onLanguageChange: (String) -> Unit,
    selectedTone: String,
    onToneChange: (String) -> Unit,
    onStart: () -> Unit
) {
    val languages = listOf("English", "Hinglish", "Hindi", "Bengali", "Spanish")
    val tones = listOf("natural", "friendly", "professional", "casual", "short")

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Surface(
            shape = CircleShape,
            color = IndigoPrimary.copy(alpha = 0.1f),
            modifier = Modifier.size(72.dp)
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = Icons.Default.AutoAwesome,
                    contentDescription = null,
                    tint = IndigoPrimary,
                    modifier = Modifier.size(36.dp)
                )
            }
        }

        Spacer(modifier = Modifier.height(20.dp))

        Text(
            text = "Share Your Experience",
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
            textAlign = TextAlign.Center
        )

        Spacer(modifier = Modifier.height(8.dp))

        Text(
            text = settings?.customWelcomeMessage
                ?: "Help us express what you liked and how we can improve. Answer 4 quick questions and we'll draft your words in natural language.",
            style = MaterialTheme.typography.bodyMedium,
            color = Slate500,
            textAlign = TextAlign.Center
        )

        Spacer(modifier = Modifier.height(28.dp))

        // Language Selector Card
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = "Select Language",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(modifier = Modifier.height(10.dp))
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    languages.forEach { lang ->
                        FilterChip(
                            selected = selectedLanguage == lang,
                            onClick = { onLanguageChange(lang) },
                            label = { Text(lang) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = IndigoPrimary.copy(alpha = 0.15f),
                                selectedLabelColor = IndigoPrimary
                            )
                        )
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        // Tone Selector Card
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = "Review Tone",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(modifier = Modifier.height(10.dp))
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    tones.forEach { tone ->
                        FilterChip(
                            selected = selectedTone == tone,
                            onClick = { onToneChange(tone) },
                            label = { Text(tone.replaceFirstChar { it.uppercase() }) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = AmberAccent.copy(alpha = 0.2f),
                                selectedLabelColor = Slate900
                            )
                        )
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(32.dp))

        Button(
            onClick = onStart,
            modifier = Modifier
                .fillMaxWidth()
                .height(52.dp)
                .testTag("start_review_button"),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary)
        ) {
            Text(
                text = "Start Review (Takes ~30s)",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold
            )
        }

        Spacer(modifier = Modifier.height(14.dp))

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center
        ) {
            Icon(
                imageVector = Icons.Default.Info,
                contentDescription = null,
                tint = Slate500,
                modifier = Modifier.size(16.dp)
            )
            Spacer(modifier = Modifier.width(6.dp))
            Text(
                text = "100% genuine. You control and edit every word.",
                style = MaterialTheme.typography.bodySmall,
                color = Slate500
            )
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CustomerQuestionStep(
    question: ReviewQuestionEntity,
    currentIndex: Int,
    totalQuestions: Int,
    currentAnswer: String,
    onAnswerChanged: (String) -> Unit,
    onNext: () -> Unit,
    onPrevious: () -> Unit
) {
    val options = remember(question.optionsJson) {
        try {
            val json = question.optionsJson
            if (json.startsWith("[")) {
                json.removeSurrounding("[", "]")
                    .split(",")
                    .map { it.trim().removeSurrounding("\"") }
                    .filter { it.isNotBlank() }
            } else emptyList()
        } catch (_: Exception) {
            emptyList()
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.SpaceBetween
    ) {
        Column {
            // Progress Bar
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Question ${currentIndex + 1} of $totalQuestions",
                    style = MaterialTheme.typography.labelMedium,
                    color = Slate500,
                    fontWeight = FontWeight.SemiBold
                )
                Text(
                    text = "${((currentIndex + 1).toFloat() / totalQuestions * 100).toInt()}%",
                    style = MaterialTheme.typography.labelMedium,
                    color = IndigoPrimary,
                    fontWeight = FontWeight.Bold
                )
            }

            Spacer(modifier = Modifier.height(8.dp))

            LinearProgressIndicator(
                progress = { (currentIndex + 1).toFloat() / totalQuestions },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(6.dp)
                    .clip(RoundedCornerShape(3.dp)),
                color = IndigoPrimary,
                trackColor = Slate100
            )

            Spacer(modifier = Modifier.height(28.dp))

            // Question Title Card
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
            ) {
                Column(modifier = Modifier.padding(20.dp)) {
                    Text(
                        text = question.question,
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onSurface
                    )

                    if (question.questionType == "multiple_choice") {
                        Text(
                            text = "Select all that apply",
                            style = MaterialTheme.typography.bodySmall,
                            color = Slate500,
                            modifier = Modifier.padding(top = 4.dp)
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(20.dp))

            // Question Inputs based on Type
            when (question.questionType) {
                "multiple_choice" -> {
                    val selectedList = remember(currentAnswer) {
                        currentAnswer.split(",").map { it.trim() }.filter { it.isNotBlank() }.toSet()
                    }
                    FlowRow(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        options.forEach { option ->
                            val isSelected = selectedList.contains(option)
                            FilterChip(
                                selected = isSelected,
                                onClick = {
                                    val updated = if (isSelected) {
                                        selectedList - option
                                    } else {
                                        selectedList + option
                                    }
                                    onAnswerChanged(updated.joinToString(", "))
                                },
                                label = {
                                    Text(
                                        text = option,
                                        style = MaterialTheme.typography.bodyMedium,
                                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                                    )
                                },
                                leadingIcon = if (isSelected) {
                                    { Icon(Icons.Default.Check, contentDescription = null, modifier = Modifier.size(16.dp)) }
                                } else null,
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = IndigoPrimary,
                                    selectedLabelColor = Color.White,
                                    selectedLeadingIconColor = Color.White
                                ),
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.height(44.dp)
                            )
                        }
                    }
                }

                "single_choice" -> {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        options.forEach { option ->
                            val isSelected = currentAnswer.equals(option, ignoreCase = true)
                            Card(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onAnswerChanged(option) },
                                shape = RoundedCornerShape(14.dp),
                                colors = CardDefaults.cardColors(
                                    containerColor = if (isSelected) IndigoPrimary.copy(alpha = 0.12f) else MaterialTheme.colorScheme.surface
                                ),
                                border = if (isSelected) CardDefaults.outlinedCardBorder().copy(brush = androidx.compose.ui.graphics.SolidColor(IndigoPrimary)) else null
                            ) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(16.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(
                                        text = option,
                                        style = MaterialTheme.typography.bodyLarge,
                                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                        color = if (isSelected) IndigoPrimary else MaterialTheme.colorScheme.onSurface
                                    )
                                    if (isSelected) {
                                        Icon(
                                            imageVector = Icons.Default.CheckCircle,
                                            contentDescription = null,
                                            tint = IndigoPrimary
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                else -> {
                    // Text / Comments
                    OutlinedTextField(
                        value = currentAnswer,
                        onValueChange = onAnswerChanged,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(140.dp)
                            .testTag("question_text_input"),
                        placeholder = {
                            Text(
                                if (question.question.lowercase().contains("order")) "e.g. Chicken Biryani, Garlic Naan..."
                                else "Share your genuine experience (positive, neutral, or suggestions are all preserved)..."
                            )
                        },
                        shape = RoundedCornerShape(14.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedContainerColor = MaterialTheme.colorScheme.surface,
                            unfocusedContainerColor = MaterialTheme.colorScheme.surface
                        )
                    )
                }
            }
        }

        // Navigation Footer
        Column(modifier = Modifier.padding(top = 24.dp)) {
            Button(
                onClick = onNext,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
                    .testTag("question_next_button"),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary)
            ) {
                Text(
                    text = if (currentIndex < totalQuestions - 1) "Next Question" else "Create My Review",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold
                )
            }

            if (currentIndex > 0) {
                Spacer(modifier = Modifier.height(10.dp))
                OutlinedButton(
                    onClick = onPrevious,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(46.dp),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Text("Previous")
                }
            }
        }
    }
}

@Composable
private fun CustomerGeneratingStep() {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        CircularProgressIndicator(
            modifier = Modifier.size(56.dp),
            color = IndigoPrimary,
            strokeWidth = 5.dp
        )

        Spacer(modifier = Modifier.height(28.dp))

        Text(
            text = "Creating your review draft...",
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold,
            textAlign = TextAlign.Center
        )

        Spacer(modifier = Modifier.height(12.dp))

        Text(
            text = "Organizing your genuine experience into natural first-person words. We never invent or fabricate facts.",
            style = MaterialTheme.typography.bodyMedium,
            color = Slate500,
            textAlign = TextAlign.Center
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CustomerReviewEditorStep(
    business: BusinessEntity?,
    reviewText: String,
    factsUsed: List<String>,
    generationCount: Int,
    maxGenerations: Int,
    isLiveAi: Boolean,
    error: String?,
    onReviewChange: (String) -> Unit,
    onRegenerate: () -> Unit,
    onCopy: () -> Unit,
    onOpenGoogle: () -> Unit,
    onStartOver: () -> Unit
) {
    var isEditing by remember { mutableStateOf(false) }
    var copiedRecently by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp)
    ) {
        // AI Badge & Status
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = if (isLiveAi) IndigoPrimary.copy(alpha = 0.12f) else AmberAccent.copy(alpha = 0.15f)
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Default.AutoAwesome,
                        contentDescription = null,
                        modifier = Modifier.size(14.dp),
                        tint = if (isLiveAi) IndigoPrimary else AmberAccent
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = if (isLiveAi) "AI Draft Ready" else "Genuine Draft Ready",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = if (isLiveAi) IndigoPrimary else Slate900
                    )
                }
            }

            Text(
                text = "${reviewText.length} characters",
                style = MaterialTheme.typography.bodySmall,
                color = Slate500
            )
        }

        Spacer(modifier = Modifier.height(12.dp))

        Text(
            text = "Your Review is Ready",
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold
        )

        Spacer(modifier = Modifier.height(6.dp))

        Text(
            text = "Please read the text below. Make any changes needed so it accurately reflects your experience.",
            style = MaterialTheme.typography.bodySmall,
            color = Slate500
        )

        Spacer(modifier = Modifier.height(16.dp))

        // Review Text Card / Editor
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                OutlinedTextField(
                    value = reviewText,
                    onValueChange = onReviewChange,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(180.dp)
                        .testTag("generated_review_textarea"),
                    shape = RoundedCornerShape(12.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedContainerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.3f),
                        unfocusedContainerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.2f)
                    )
                )

                Spacer(modifier = Modifier.height(10.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "You can freely edit or rephrase above.",
                        style = MaterialTheme.typography.bodySmall,
                        color = Slate500
                    )
                    IconButton(onClick = { isEditing = !isEditing }, modifier = Modifier.size(32.dp)) {
                        Icon(
                            imageVector = Icons.Default.Edit,
                            contentDescription = "Edit Review",
                            tint = IndigoPrimary,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }
        }

        // Facts Used tags
        if (factsUsed.isNotEmpty()) {
            Spacer(modifier = Modifier.height(14.dp))
            Text(
                text = "Facts incorporated:",
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.SemiBold,
                color = Slate500
            )
            Spacer(modifier = Modifier.height(6.dp))
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                factsUsed.forEach { fact ->
                    Surface(
                        shape = RoundedCornerShape(8.dp),
                        color = Slate100
                    ) {
                        Text(
                            text = fact,
                            style = MaterialTheme.typography.bodySmall,
                            color = Slate700,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                        )
                    }
                }
            }
        }

        if (error != null) {
            Spacer(modifier = Modifier.height(12.dp))
            Text(
                text = error,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.error
            )
        }

        Spacer(modifier = Modifier.height(24.dp))

        // Action Buttons
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            OutlinedButton(
                onClick = onRegenerate,
                enabled = generationCount < maxGenerations,
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp)
                    .testTag("regenerate_button"),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Regenerate (${maxGenerations - generationCount})")
            }

            Button(
                onClick = {
                    onCopy()
                    copiedRecently = true
                },
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp)
                    .testTag("copy_review_button"),
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (copiedRecently) EmeraldSuccess else IndigoPrimary
                )
            ) {
                Icon(
                    imageVector = if (copiedRecently) Icons.Default.Check else Icons.Default.ContentCopy,
                    contentDescription = null,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(if (copiedRecently) "Copied!" else "Copy Review")
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        // Continue to Google Button (Primary Action)
        Button(
            onClick = onOpenGoogle,
            modifier = Modifier
                .fillMaxWidth()
                .height(52.dp)
                .testTag("continue_to_google_button"),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(containerColor = AmberAccent)
        ) {
            Icon(Icons.Default.Star, contentDescription = null, tint = Slate900, modifier = Modifier.size(18.dp))
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = "Continue to Google Review",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = Slate900
            )
        }

        Spacer(modifier = Modifier.height(16.dp))

        TextButton(
            onClick = onStartOver,
            modifier = Modifier.align(Alignment.CenterHorizontally)
        ) {
            Icon(Icons.Default.RestartAlt, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(modifier = Modifier.width(4.dp))
            Text("Start Over", color = Slate500)
        }
    }
}

@Composable
private fun CustomerSuccessStep(
    business: BusinessEntity?,
    settings: BusinessSettingsEntity?,
    onFinish: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Surface(
            shape = CircleShape,
            color = EmeraldSuccess.copy(alpha = 0.15f),
            modifier = Modifier.size(80.dp)
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = Icons.Default.CheckCircle,
                    contentDescription = null,
                    tint = EmeraldSuccess,
                    modifier = Modifier.size(44.dp)
                )
            }
        }

        Spacer(modifier = Modifier.height(24.dp))

        Text(
            text = "Thank You!",
            style = MaterialTheme.typography.headlineMedium,
            fontWeight = FontWeight.Bold,
            textAlign = TextAlign.Center
        )

        Spacer(modifier = Modifier.height(12.dp))

        Text(
            text = settings?.customThankYouMessage
                ?: "Thank you for sharing your thoughts! Your review means the world to ${business?.name ?: "our team"}.",
            style = MaterialTheme.typography.bodyMedium,
            color = Slate500,
            textAlign = TextAlign.Center
        )

        Spacer(modifier = Modifier.height(36.dp))

        Button(
            onClick = onFinish,
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary)
        ) {
            Text("Done", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        }
    }
}
