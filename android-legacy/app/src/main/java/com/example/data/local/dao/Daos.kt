package com.example.data.local.dao

import androidx.room.Dao
import androidx.room.Database
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.RoomDatabase
import androidx.room.Update
import com.example.data.local.entity.AuditLogEntity
import com.example.data.local.entity.BusinessEntity
import com.example.data.local.entity.BusinessSettingsEntity
import com.example.data.local.entity.QrCampaignEntity
import com.example.data.local.entity.QrScanEntity
import com.example.data.local.entity.ReviewQuestionEntity
import com.example.data.local.entity.ReviewResponseEntity
import com.example.data.local.entity.ReviewSessionEntity
import com.example.data.local.entity.UserProfileEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface BusinessDao {
    @Query("SELECT * FROM businesses ORDER BY createdAt DESC")
    fun getAllBusinesses(): Flow<List<BusinessEntity>>

    @Query("SELECT * FROM businesses WHERE id = :id LIMIT 1")
    fun getBusinessById(id: String): Flow<BusinessEntity?>

    @Query("SELECT * FROM businesses WHERE slug = :slug LIMIT 1")
    fun getBusinessBySlug(slug: String): Flow<BusinessEntity?>

    @Query("SELECT * FROM businesses WHERE slug = :slug LIMIT 1")
    suspend fun findBusinessBySlug(slug: String): BusinessEntity?

    @Query("SELECT * FROM businesses WHERE id = :id LIMIT 1")
    suspend fun findBusinessById(id: String): BusinessEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(business: BusinessEntity)

    @Update
    suspend fun update(business: BusinessEntity)

    @Query("DELETE FROM businesses WHERE id = :id")
    suspend fun deleteById(id: String)
}

@Dao
interface BusinessSettingsDao {
    @Query("SELECT * FROM business_settings WHERE businessId = :businessId LIMIT 1")
    fun getSettingsForBusiness(businessId: String): Flow<BusinessSettingsEntity?>

    @Query("SELECT * FROM business_settings WHERE businessId = :businessId LIMIT 1")
    suspend fun findSettingsForBusiness(businessId: String): BusinessSettingsEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrUpdate(settings: BusinessSettingsEntity)
}

@Dao
interface ReviewQuestionDao {
    @Query("SELECT * FROM review_questions WHERE businessId = :businessId ORDER BY displayOrder ASC, createdAt ASC")
    fun getQuestionsForBusiness(businessId: String): Flow<List<ReviewQuestionEntity>>

    @Query("SELECT * FROM review_questions WHERE businessId = :businessId AND isActive = 1 ORDER BY displayOrder ASC, createdAt ASC")
    suspend fun getActiveQuestions(businessId: String): List<ReviewQuestionEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertQuestions(questions: List<ReviewQuestionEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertQuestion(question: ReviewQuestionEntity)

    @Update
    suspend fun updateQuestion(question: ReviewQuestionEntity)

    @Query("DELETE FROM review_questions WHERE id = :id")
    suspend fun deleteQuestion(id: String)

    @Query("DELETE FROM review_questions WHERE businessId = :businessId")
    suspend fun deleteQuestionsForBusiness(businessId: String)
}

@Dao
interface QrCampaignDao {
    @Query("SELECT * FROM qr_campaigns WHERE businessId = :businessId ORDER BY createdAt ASC")
    fun getCampaignsForBusiness(businessId: String): Flow<List<QrCampaignEntity>>

    @Query("SELECT * FROM qr_campaigns WHERE id = :id LIMIT 1")
    fun getCampaignById(id: String): Flow<QrCampaignEntity?>

    @Query("SELECT * FROM qr_campaigns WHERE businessId = :businessId AND slug = :slug LIMIT 1")
    suspend fun getCampaignBySlug(businessId: String, slug: String): QrCampaignEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(campaign: QrCampaignEntity)

    @Update
    suspend fun update(campaign: QrCampaignEntity)

    @Query("UPDATE qr_campaigns SET scanCount = scanCount + 1, updatedAt = :timestamp WHERE id = :id")
    suspend fun incrementScanCount(id: String, timestamp: Long = System.currentTimeMillis())

    @Query("DELETE FROM qr_campaigns WHERE id = :id")
    suspend fun deleteById(id: String)
}

@Dao
interface ReviewSessionDao {
    @Query("SELECT * FROM review_sessions WHERE businessId = :businessId ORDER BY createdAt DESC")
    fun getSessionsForBusiness(businessId: String): Flow<List<ReviewSessionEntity>>

    @Query("SELECT * FROM review_sessions WHERE id = :id LIMIT 1")
    fun getSessionById(id: String): Flow<ReviewSessionEntity?>

    @Query("SELECT * FROM review_sessions WHERE id = :id LIMIT 1")
    suspend fun findSessionById(id: String): ReviewSessionEntity?

    @Query("SELECT * FROM review_sessions WHERE sessionToken = :token LIMIT 1")
    suspend fun findSessionByToken(token: String): ReviewSessionEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(session: ReviewSessionEntity)

    @Update
    suspend fun update(session: ReviewSessionEntity)
}

@Dao
interface ReviewResponseDao {
    @Query("SELECT * FROM review_responses WHERE sessionId = :sessionId ORDER BY createdAt ASC")
    fun getResponsesForSession(sessionId: String): Flow<List<ReviewResponseEntity>>

    @Query("SELECT * FROM review_responses WHERE sessionId = :sessionId ORDER BY createdAt ASC")
    suspend fun findResponsesForSession(sessionId: String): List<ReviewResponseEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertResponses(responses: List<ReviewResponseEntity>)
}

@Dao
interface QrScanDao {
    @Query("SELECT * FROM qr_scans WHERE businessId = :businessId ORDER BY createdAt DESC")
    fun getScansForBusiness(businessId: String): Flow<List<QrScanEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(scan: QrScanEntity)
}

@Dao
interface AuditLogDao {
    @Query("SELECT * FROM audit_logs WHERE businessId = :businessId ORDER BY createdAt DESC LIMIT 100")
    fun getLogsForBusiness(businessId: String): Flow<List<AuditLogEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(log: AuditLogEntity)
}

@Dao
interface UserProfileDao {
    @Query("SELECT * FROM profiles LIMIT 1")
    fun getUserProfile(): Flow<UserProfileEntity?>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOrUpdate(profile: UserProfileEntity)
}

@Database(
    entities = [
        BusinessEntity::class,
        BusinessSettingsEntity::class,
        ReviewQuestionEntity::class,
        QrCampaignEntity::class,
        ReviewSessionEntity::class,
        ReviewResponseEntity::class,
        QrScanEntity::class,
        AuditLogEntity::class,
        UserProfileEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun businessDao(): BusinessDao
    abstract fun businessSettingsDao(): BusinessSettingsDao
    abstract fun reviewQuestionDao(): ReviewQuestionDao
    abstract fun qrCampaignDao(): QrCampaignDao
    abstract fun reviewSessionDao(): ReviewSessionDao
    abstract fun reviewResponseDao(): ReviewResponseDao
    abstract fun qrScanDao(): QrScanDao
    abstract fun auditLogDao(): AuditLogDao
    abstract fun userProfileDao(): UserProfileDao
}
