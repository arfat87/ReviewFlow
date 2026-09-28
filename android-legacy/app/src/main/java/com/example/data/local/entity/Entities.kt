package com.example.data.local.entity

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "businesses")
data class BusinessEntity(
    @PrimaryKey val id: String,
    val ownerId: String,
    val name: String,
    val slug: String,
    val category: String,
    val description: String,
    val logoUrl: String = "",
    val coverImageUrl: String = "",
    val address: String = "",
    val city: String = "",
    val state: String = "",
    val country: String = "",
    val phone: String = "",
    val websiteUrl: String = "",
    val googleReviewUrl: String = "",
    val primaryColorHex: String = "#4F46E5",
    val secondaryColorHex: String = "#F59E0B",
    val isActive: Boolean = true,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "business_settings")
data class BusinessSettingsEntity(
    @PrimaryKey val id: String,
    val businessId: String,
    val defaultLanguage: String = "en",
    val defaultReviewTone: String = "natural", // natural, friendly, professional, casual, short, detailed
    val reviewLength: String = "medium", // short, medium, detailed
    val allowRegenerate: Boolean = true,
    val allowCustomerEdit: Boolean = true,
    val showLogo: Boolean = true,
    val showBusinessDescription: Boolean = true,
    val showGoogleButton: Boolean = true,
    val showCopyButton: Boolean = true,
    val showQuestions: Boolean = true,
    val customWelcomeMessage: String = "Share your genuine experience with us. Your feedback helps us and other customers!",
    val customThankYouMessage: String = "Thank you for sharing your thoughts! We truly appreciate your time.",
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "review_questions")
data class ReviewQuestionEntity(
    @PrimaryKey val id: String,
    val businessId: String,
    val question: String,
    val questionType: String, // single_choice, multiple_choice, text, rating, yes_no
    val optionsJson: String, // JSON array of options e.g. ["Food", "Service", "Ambience"]
    val isRequired: Boolean = false,
    val isActive: Boolean = true,
    val displayOrder: Int = 0,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "qr_campaigns")
data class QrCampaignEntity(
    @PrimaryKey val id: String,
    val businessId: String,
    val name: String, // e.g. "Main Counter QR", "Table 1 QR", "Bill QR"
    val slug: String, // e.g. "main", "table", "bill"
    val destinationType: String = "review_assistant",
    val isActive: Boolean = true,
    val scanCount: Int = 0,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "review_sessions")
data class ReviewSessionEntity(
    @PrimaryKey val id: String,
    val businessId: String,
    val qrCampaignId: String? = null,
    val sessionToken: String,
    val language: String = "en",
    val tone: String = "natural",
    val status: String = "started", // started, questions_completed, review_generated, copied, google_opened, completed, abandoned
    val generatedReview: String? = null,
    val customerEditedReview: String? = null,
    val factsUsedJson: String? = null,
    val generationCount: Int = 0,
    val startedAt: Long = System.currentTimeMillis(),
    val completedAt: Long? = null,
    val copiedAt: Long? = null,
    val googleClickedAt: Long? = null,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "review_responses")
data class ReviewResponseEntity(
    @PrimaryKey val id: String,
    val sessionId: String,
    val questionId: String,
    val questionText: String,
    val responseText: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "qr_scans")
data class QrScanEntity(
    @PrimaryKey val id: String,
    val qrCampaignId: String,
    val businessId: String,
    val sessionId: String? = null,
    val deviceType: String = "Mobile",
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "audit_logs")
data class AuditLogEntity(
    @PrimaryKey val id: String,
    val businessId: String,
    val action: String,
    val metadata: String = "",
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "profiles")
data class UserProfileEntity(
    @PrimaryKey val id: String,
    val userId: String,
    val fullName: String,
    val email: String,
    val createdAt: Long = System.currentTimeMillis()
)
