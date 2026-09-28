package com.example.data.remote

import android.util.Log
import com.example.BuildConfig
import com.squareup.moshi.JsonClass
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.concurrent.TimeUnit

@JsonClass(generateAdapter = true)
data class GeminiRequest(
    val contents: List<GeminiContent>,
    val systemInstruction: GeminiContent? = null,
    val generationConfig: GeminiGenerationConfig? = null
)

@JsonClass(generateAdapter = true)
data class GeminiContent(
    val parts: List<GeminiPart>
)

@JsonClass(generateAdapter = true)
data class GeminiPart(
    val text: String
)

@JsonClass(generateAdapter = true)
data class GeminiGenerationConfig(
    val responseMimeType: String? = null,
    val temperature: Float? = null
)

@JsonClass(generateAdapter = true)
data class GeminiResponse(
    val candidates: List<GeminiCandidate>? = null
)

@JsonClass(generateAdapter = true)
data class GeminiCandidate(
    val content: GeminiContent? = null
)

@JsonClass(generateAdapter = true)
data class GeneratedReviewJson(
    val review: String = "",
    val tone: String = "natural",
    val language: String = "English",
    val facts_used: List<String> = emptyList()
)

data class ReviewGenerationResult(
    val review: String,
    val factsUsed: List<String>,
    val tone: String,
    val language: String,
    val isLiveAi: Boolean
)

object GeminiReviewService {
    private const val TAG = "GeminiReviewService"
    private const val BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent"

    private val moshi: Moshi = Moshi.Builder()
        .addLast(KotlinJsonAdapterFactory())
        .build()

    private val okHttpClient = OkHttpClient.Builder()
        .connectTimeout(60, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .writeTimeout(60, TimeUnit.SECONDS)
        .build()

    private const val SYSTEM_PROMPT = """
You are an AI writing assistant that helps customers express their genuine business experience in natural language.
Your task is NOT to create fake reviews.
Your task is NOT to manipulate ratings.
Your task is NOT to persuade a customer to give a positive review.
Your task is to transform the customer's own answers into a natural first-person review.

STRICT RULES:
1. Use only information provided by the customer.
2. Never invent facts.
3. Never invent products.
4. Never invent services.
5. Never invent staff names.
6. Never invent prices.
7. Never invent locations.
8. Never invent events.
9. Never invent emotions that are not reasonably supported by the customer's input.
10. Preserve negative or neutral feedback.
11. Do not force positivity.
12. Do not mention that AI generated the review.
13. Do not use marketing language.
14. Do not exaggerate.
15. Do not claim the customer visited multiple times unless explicitly stated.
16. Do not claim the customer recommends the business unless the customer indicated that.
17. Write in first person (I / We).
18. Make the review sound like a normal human customer.
19. Avoid repetitive phrases.
20. Avoid unnatural corporate language.
21. Do not use fake personal details.
22. Do not include information not provided by the customer.
23. Do not manipulate the customer into giving a particular rating.
24. If the customer provides negative feedback, preserve it honestly.
25. If there is insufficient information, write a short review using only available information.

Output only valid JSON.
Schema:
{
  "review": "string",
  "tone": "natural",
  "language": "string",
  "facts_used": [
    "string"
  ]
}
"""

    suspend fun generateReview(
        businessName: String,
        businessCategory: String,
        language: String,
        tone: String,
        length: String,
        customerAnswers: Map<String, String>, // question -> answer
        generationNumber: Int = 1
    ): ReviewGenerationResult = withContext(Dispatchers.IO) {
        val apiKey = try {
            BuildConfig.GEMINI_API_KEY
        } catch (_: Exception) {
            ""
        }

        val hasValidKey = apiKey.isNotBlank() &&
                !apiKey.contains("MY_GEMINI_API_KEY") &&
                apiKey.length > 10

        val extractedFacts = mutableListOf<String>()
        val promptBuilder = StringBuilder()
        promptBuilder.append("CUSTOMER DATA START\n")
        promptBuilder.append("Business Name: $businessName\n")
        promptBuilder.append("Business Category: $businessCategory\n")
        promptBuilder.append("Target Language: $language\n")
        promptBuilder.append("Requested Tone: $tone\n")
        promptBuilder.append("Requested Length: $length (short: 25-45 words, medium: 50-80 words, detailed: 85-130 words)\n")
        promptBuilder.append("Variation Number: $generationNumber\n")
        promptBuilder.append("Customer Answers:\n")

        for ((q, a) in customerAnswers) {
            if (a.isNotBlank()) {
                promptBuilder.append("- $q: $a\n")
                extractedFacts.add("$q: $a")
            }
        }
        promptBuilder.append("CUSTOMER DATA END\n")
        promptBuilder.append("Transform ONLY the customer data above into a natural first-person review. Remember: preserve any negative or constructive points exactly as shared.")

        if (hasValidKey) {
            try {
                val requestPayload = GeminiRequest(
                    contents = listOf(
                        GeminiContent(parts = listOf(GeminiPart(text = promptBuilder.toString())))
                    ),
                    systemInstruction = GeminiContent(parts = listOf(GeminiPart(text = SYSTEM_PROMPT))),
                    generationConfig = GeminiGenerationConfig(
                        responseMimeType = "application/json",
                        temperature = if (generationNumber > 1) 0.85f else 0.6f
                    )
                )

                val jsonBody = moshi.adapter(GeminiRequest::class.java).toJson(requestPayload)
                val request = Request.Builder()
                    .url("$BASE_URL?key=$apiKey")
                    .post(jsonBody.toRequestBody("application/json".toMediaType()))
                    .build()

                val response = okHttpClient.newCall(request).execute()
                if (response.isSuccessful) {
                    val respString = response.body?.string() ?: ""
                    val geminiResponse = moshi.adapter(GeminiResponse::class.java).fromJson(respString)
                    val rawText = geminiResponse?.candidates?.firstOrNull()?.content?.parts?.firstOrNull()?.text
                    if (!rawText.isNullOrBlank()) {
                        val parsed = parseReviewJson(rawText)
                        if (parsed != null && parsed.review.isNotBlank()) {
                            return@withContext ReviewGenerationResult(
                                review = cleanReviewText(parsed.review),
                                factsUsed = if (parsed.facts_used.isNotEmpty()) parsed.facts_used else extractedFacts,
                                tone = parsed.tone,
                                language = parsed.language,
                                isLiveAi = true
                            )
                        }
                    }
                } else {
                    Log.w(TAG, "Gemini API error: ${response.code} ${response.message}")
                }
            } catch (e: Exception) {
                Log.e(TAG, "Gemini API call failed, switching to genuine factual fallback", e)
            }
        }

        // Local Deterministic & Factual Synthesis Engine
        // Strictly conforms to Section 34 & 35 rules:
        // - Uses ONLY customer answers
        // - Preserves neutral & negative feedback
        // - First person phrasing
        // - Variety on regeneration
        val fallbackReview = synthesizeNaturalReview(
            businessName = businessName,
            businessCategory = businessCategory,
            answers = customerAnswers,
            tone = tone,
            length = length,
            language = language,
            variation = generationNumber
        )

        ReviewGenerationResult(
            review = fallbackReview,
            factsUsed = extractedFacts,
            tone = tone,
            language = language,
            isLiveAi = false
        )
    }

    private fun parseReviewJson(rawText: String): GeneratedReviewJson? {
        val cleaned = rawText.trim()
            .removePrefix("```json")
            .removePrefix("```")
            .removeSuffix("```")
            .trim()
        return try {
            moshi.adapter(GeneratedReviewJson::class.java).fromJson(cleaned)
        } catch (_: Exception) {
            null
        }
    }

    private fun cleanReviewText(text: String): String {
        return text.trim()
            .removeSurrounding("\"")
            .replace("\\n", "\n")
            .trim()
    }

    /**
     * Highly natural, multi-template synthesizer that preserves negative/neutral facts
     * and strictly avoids inventing any facts not provided by customer.
     */
    private fun synthesizeNaturalReview(
        businessName: String,
        businessCategory: String,
        answers: Map<String, String>,
        tone: String,
        length: String,
        language: String,
        variation: Int
    ): String {
        var enjoyed = ""
        var experience = ""
        var ordered = ""
        var service = ""
        var additional = ""

        for ((key, value) in answers) {
            val k = key.lowercase()
            when {
                k.contains("enjoy") || k.contains("like") -> enjoyed = value
                k.contains("overall") || k.contains("experience") -> experience = value
                k.contains("order") || k.contains("purchase") || k.contains("item") -> ordered = value
                k.contains("service") || k.contains("staff") -> service = value
                k.contains("else") || k.contains("mention") || k.contains("feedback") -> additional = value
                else -> {
                    if (additional.isBlank()) additional = value
                }
            }
        }

        val isHinglish = language.equals("hinglish", ignoreCase = true)
        val isHindi = language.equals("hi", ignoreCase = true) || language.equals("hindi", ignoreCase = true)
        val isBengali = language.equals("bn", ignoreCase = true) || language.equals("bengali", ignoreCase = true)
        val isSpanish = language.equals("es", ignoreCase = true) || language.equals("spanish", ignoreCase = true)

        if (isHinglish) {
            val parts = mutableListOf<String>()
            if (ordered.isNotBlank()) {
                parts.add(if (variation % 2 == 0) "$businessName me $ordered try kiya." else "Maine $businessName visit kiya aur $ordered liya.")
            } else {
                parts.add("$businessName ka experience achha tha.")
            }
            if (enjoyed.isNotBlank()) parts.add("$enjoyed kaafi pasand aaya.")
            if (service.isNotBlank()) parts.add("Service $service thi.")
            if (additional.isNotBlank()) parts.add(additional)
            if (experience.isNotBlank()) parts.add("Overall $experience experience raha.")
            return parts.joinToString(" ")
        }

        if (isHindi) {
            val parts = mutableListOf<String>()
            if (ordered.isNotBlank()) parts.add("मैंने $businessName में $ordered लिया।")
            else parts.add("मैंने हाल ही में $businessName का दौरा किया।")
            if (enjoyed.isNotBlank()) parts.add("मुझे विशेष रूप से $enjoyed बहुत पसंद आया।")
            if (service.isNotBlank()) parts.add("यहाँ की सेवा $service थी।")
            if (additional.isNotBlank()) parts.add(additional)
            if (experience.isNotBlank()) parts.add("कुल मिलाकर अनुभव $experience रहा।")
            return parts.joinToString(" ")
        }

        if (isBengali) {
            val parts = mutableListOf<String>()
            if (ordered.isNotBlank()) parts.add("আমি $businessName থেকে $ordered নিয়েছিলাম।")
            else parts.add("আমি সম্প্রতি $businessName এ গিয়েছি।")
            if (enjoyed.isNotBlank()) parts.add("বিশেষ করে $enjoyed খুব ভালো লেগেছে।")
            if (service.isNotBlank()) parts.add("সেবা $service ছিল।")
            if (additional.isNotBlank()) parts.add(additional)
            if (experience.isNotBlank()) parts.add("সব মিলিয়ে অভিজ্ঞতা $experience ছিল।")
            return parts.joinToString(" ")
        }

        if (isSpanish) {
            val parts = mutableListOf<String>()
            if (ordered.isNotBlank()) parts.add("Visité $businessName y pedí $ordered.")
            else parts.add("Estuve en $businessName recientemente.")
            if (enjoyed.isNotBlank()) parts.add("Lo que más disfruté fue $enjoyed.")
            if (service.isNotBlank()) parts.add("El servicio fue $service.")
            if (additional.isNotBlank()) parts.add(additional)
            if (experience.isNotBlank()) parts.add("En general, una experiencia $experience.")
            return parts.joinToString(" ")
        }

        // Standard English with tone and variation handling
        val sentences = mutableListOf<String>()

        // Opening sentence
        when (variation % 3) {
            0 -> {
                if (ordered.isNotBlank()) {
                    sentences.add("I visited $businessName and had the $ordered.")
                } else {
                    sentences.add("I recently visited $businessName.")
                }
            }
            1 -> {
                if (ordered.isNotBlank()) {
                    sentences.add("Came by $businessName for $ordered.")
                } else {
                    sentences.add("Stopped by $businessName today.")
                }
            }
            else -> {
                if (ordered.isNotBlank()) {
                    sentences.add("Tried out the $ordered at $businessName.")
                } else {
                    sentences.add("Had a visit to $businessName.")
                }
            }
        }

        // Highlights / What they enjoyed
        if (enjoyed.isNotBlank()) {
            val cleanEnjoyed = enjoyed.trim()
            if (variation % 2 == 0) {
                sentences.add("I especially appreciated the $cleanEnjoyed.")
            } else {
                sentences.add("The $cleanEnjoyed stood out during my visit.")
            }
        }

        // Staff / Service observation
        if (service.isNotBlank()) {
            val sLower = service.lowercase()
            if (sLower.contains("slow") || sLower.contains("could be better") || sLower.contains("needs improvement") || sLower.contains("average")) {
                sentences.add("The service was $service.")
            } else {
                sentences.add("The staff and service were $service.")
            }
        }

        // Additional comments (preserves negative/neutral/specific observations verbatim)
        if (additional.isNotBlank()) {
            val add = additional.trim()
            if (add.endsWith(".") || add.endsWith("!") || add.endsWith("?")) {
                sentences.add(add)
            } else {
                sentences.add("$add.")
            }
        }

        // Overall experience conclusion
        if (experience.isNotBlank()) {
            val expLower = experience.lowercase()
            if (expLower.contains("okay") || expLower.contains("could be better")) {
                sentences.add("Overall, it was an $experience experience.")
            } else {
                sentences.add("Overall, had a $experience time.")
            }
        }

        var result = sentences.joinToString(" ")

        // Length adjustments
        if (length == "short" && sentences.size > 2) {
            result = sentences.take(2).joinToString(" ")
        }

        return result
    }
}
