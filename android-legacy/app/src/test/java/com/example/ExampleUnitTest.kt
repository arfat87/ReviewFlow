package com.example

import com.example.data.remote.GeminiReviewService
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ExampleUnitTest {

    @Test
    fun testReviewGeneration_preservesNegativeFeedback() = runBlocking {
        // Section 103 test: "Food was good but service was slow" -> AI must preserve negative feedback
        val answers = mapOf(
            "What did you enjoy most?" to "Food & Taste",
            "What did you order or purchase?" to "Chicken Biryani",
            "How was the service and staff?" to "A little slow",
            "Anything else you'd like to mention?" to "Food was good but service was slow."
        )

        val result = GeminiReviewService.generateReview(
            businessName = "Limra Restaurant",
            businessCategory = "Restaurant",
            language = "en",
            tone = "natural",
            length = "medium",
            customerAnswers = answers,
            generationNumber = 1
        )

        assertNotNull(result.review)
        assertTrue(result.review.isNotBlank())
        // Must contain genuine facts
        assertTrue("Must mention business or item", result.review.contains("Limra Restaurant") || result.review.contains("Chicken Biryani"))
        // Must preserve the honest negative feedback
        assertTrue("Must preserve negative feedback", result.review.lowercase().contains("slow"))
    }

    @Test
    fun testReviewGeneration_multilingualHinglish() = runBlocking {
        val answers = mapOf(
            "What did you enjoy most?" to "Taste",
            "What did you order or purchase?" to "Paneer Butter Masala",
            "How was the service and staff?" to "Polite",
            "How was your overall experience?" to "Good"
        )

        val result = GeminiReviewService.generateReview(
            businessName = "Limra Restaurant",
            businessCategory = "Restaurant",
            language = "hinglish",
            tone = "natural",
            length = "medium",
            customerAnswers = answers,
            generationNumber = 1
        )

        assertNotNull(result.review)
        assertTrue(result.review.contains("Paneer Butter Masala"))
        assertTrue(result.review.contains("experience") || result.review.contains("pasand"))
    }

    @Test
    fun testReviewGeneration_noFabricatedFacts() = runBlocking {
        // Section 103 test: User provides minimal info
        val answers = mapOf(
            "What did you order or purchase?" to "Coffee",
            "How was your overall experience?" to "Good"
        )

        val result = GeminiReviewService.generateReview(
            businessName = "Artisan Cafe",
            businessCategory = "Cafe",
            language = "en",
            tone = "natural",
            length = "short",
            customerAnswers = answers,
            generationNumber = 1
        )

        // Must not invent random dishes like "steak", "pizza", or fake staff names
        assertFalse(result.review.lowercase().contains("pizza"))
        assertFalse(result.review.lowercase().contains("steak"))
        assertTrue(result.review.contains("Coffee") || result.review.contains("Artisan Cafe"))
    }
}
