import type { CustomerAnswer, ReviewTone, SyncedReview } from '../types/index.ts';

/**
 * Common stopwords to avoid extracting as search keywords
 */
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
  'is', 'was', 'are', 'were', 'it', 'its', 'we', 'us', 'our', 'my', 'i', 'had', 'have',
  'very', 'really', 'too', 'so', 'just', 'all', 'any', 'some', 'got', 'ordered', 'tried'
]);

/**
 * Sanitizes and cleans a single keyword or phrase
 */
export function cleanKeyword(raw: string): string {
  if (!raw) return '';
  const cleaned = raw
    .replace(/[-_]/g, ' ')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  
  if (cleaned.length < 3 || cleaned.length > 50) return '';
  if (STOP_WORDS.has(cleaned.toLowerCase())) return '';

  // Title-case format for clean presentation
  return cleaned
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Extracts high-value search keywords (e.g., specific dishes, ambiance, services)
 * from customer questions and answers.
 */
export function extractKeywordsFromCustomerAnswers(answers: CustomerAnswer[], category = 'RESTAURANT'): string[] {
  const extracted: Set<string> = new Set();

  for (const item of answers) {
    const qLower = (item.questionText || '').toLowerCase();
    const aText = (item.answerText || '').trim();
    if (!aText) continue;

    // Ordered items / Dishes (highest SEO ranking value for food searches)
    if (qLower.includes('order') || qLower.includes('dish') || qLower.includes('drink') || qLower.includes('bought') || qLower.includes('purchase')) {
      // Split by commas, 'and', '+', '&', ';'
      const parts = aText.split(/[,+;&]|\band\b/i);
      for (const part of parts) {
        const cleaned = cleanKeyword(part);
        if (cleaned) {
          extracted.add(cleaned);
        }
      }
    } 
    // Ambiance, service, and special highlights
    else if (qLower.includes('ambiance') || qLower.includes('atmosphere') || qLower.includes('vibe')) {
      if (/family/i.test(aText)) extracted.add('Family Friendly Dining');
      if (/cozy|romantic/i.test(aText)) extracted.add('Cozy Ambiance');
      if (/music|lighting/i.test(aText)) extracted.add('Lively Dining Atmosphere');
    }
    else if (qLower.includes('service') || qLower.includes('staff') || qLower.includes('hospitality')) {
      if (/fast|quick/i.test(aText)) extracted.add('Quick Courteous Service');
      if (/warm|friendly|attentive/i.test(aText)) extracted.add('Attentive Hospitality');
    }
  }

  // Fallback defaults if few items extracted
  if (extracted.size === 0 && category === 'RESTAURANT') {
    extracted.add('Specialty Dishes');
  }

  return Array.from(extracted);
}

/**
 * Extracts keywords mentioned in an existing review comment
 */
export function extractKeywordsFromReviewText(text: string, existingKeywords: string[] = []): string[] {
  if (!text) return [];
  const found: Set<string> = new Set();
  const lowerText = text.toLowerCase();

  // Check if any existing target keywords are in the text
  for (const kw of existingKeywords) {
    if (lowerText.includes(kw.toLowerCase())) {
      found.add(kw);
    }
  }

  // Pattern extract food or dining mentions
  const commonTerms = [
    'Biryani', 'Butter Chicken', 'Tandoori', 'Naan', 'Kebab', 'Pizza', 'Burger',
    'Coffee', 'Dessert', 'Dal Makhani', 'Paneer Tikka', 'Pasta', 'Mocktail',
    'Family Dining', 'Outdoor Seating', 'Live Music', 'Late Night Food'
  ];

  for (const term of commonTerms) {
    if (lowerText.includes(term.toLowerCase())) {
      found.add(term);
    }
  }

  return Array.from(found);
}

/**
 * Generates an instant personalized appreciation message from the restaurant
 * directly displayed to the customer upon completing their review draft.
 */
export function generateInstantCustomerReply(options: {
  businessName: string;
  itemsMentioned?: string[];
  sentiment?: string;
  customerName?: string;
  signature?: string;
  language?: string;
}): string {
  const { businessName, itemsMentioned = [], sentiment = 'positive', signature = 'Chef & Management Team', language = 'en' } = options;
  const itemsText = itemsMentioned.slice(0, 2).join(' and ');

  if (language === 'hi') {
    if (itemsText) {
      return `${businessName} की तरफ से आपका धन्यवाद! हमें खुशी है कि आपको हमारा ${itemsText} पसंद आया। हमारी पूरी टीम आपका स्वागत करने के लिए हमेशा तत्पर है। फिर ज़रूर पधारें! - ${signature}`;
    }
    return `${businessName} की तरफ से आपका हार्दिक धन्यवाद! आपकी राय हमारे लिए बहुत अनमोल है। हम जल्द ही आपका पुनः स्वागत करने की आशा करते हैं। - ${signature}`;
  }

  if (language === 'hinglish') {
    if (itemsText) {
      return `${businessName} ki taraf se thank you so much! Hum bohot khush hain ki aapko hamara ${itemsText} pasand aaya. Hamari kitchen aur staff team aapko phir se serve karne ke liye ready hai! - ${signature}`;
    }
    return `${businessName} ki taraf se shukriya! Aapka valuable review hamare liye bohot matter karta hai. Jaldi hi dubara visit karein! - ${signature}`;
  }

  // English (default)
  if (sentiment === 'critical' || sentiment === 'mixed') {
    return `Thank you for taking the time to share your feedback with us at ${businessName}. We value your honesty and will immediately share your notes with our team to improve your next experience. - ${signature}`;
  }

  if (itemsText) {
    return `Thank you so much for visiting ${businessName}! We are overjoyed that you enjoyed our ${itemsText}. Our chefs and service team put their heart into crafting every order. We can't wait to see you again soon! - ${signature}`;
  }

  return `Thank you so much for your kind support of ${businessName}! Your honest review means the world to our team. We look forward to welcoming you back soon! - ${signature}`;
}

/**
 * Generates an AI-powered, SEO-keyword enriched auto-reply for incoming public / synced reviews.
 * Weaving target search keywords into owner responses boosts Google Local SEO and Google Maps ranking.
 */
export function generateAutoReplyForReview(options: {
  review: SyncedReview;
  businessName: string;
  targetKeywords?: string[];
  signature?: string;
  tone?: ReviewTone;
  includeKeywords?: boolean;
}): { replyText: string; keywordsUsed: string[] } {
  const {
    review,
    businessName,
    targetKeywords = [],
    signature = 'Management & Team',
    includeKeywords = true,
  } = options;

  const reviewer = review.reviewerName ? review.reviewerName.split(' ')[0] : 'Guest';
  const isPositive = review.starRating >= 4;
  const keywordsUsed: string[] = [];

  // Pick up to 2 target search keywords to weave naturally into the reply
  let seoFragment = '';
  if (includeKeywords && isPositive && targetKeywords.length > 0) {
    // Pick keywords that are either in the review comment or from the target bank
    const relevant = targetKeywords.filter(kw => 
      review.comment.toLowerCase().includes(kw.toLowerCase())
    );
    const chosen = relevant.length > 0 ? relevant.slice(0, 2) : targetKeywords.slice(0, 2);

    if (chosen.length > 0) {
      chosen.forEach(k => keywordsUsed.push(k));
      if (chosen.length === 1) {
        seoFragment = ` We take great pride in our signature ${chosen[0]} and serving our community.`;
      } else {
        seoFragment = ` We are committed to serving the best ${chosen[0]} alongside unforgettable ${chosen[1].toLowerCase()}.`;
      }
    }
  }

  let replyBody = '';

  if (review.starRating === 5) {
    replyBody = `Hi ${reviewer}, thank you so much for the fantastic 5-star review! We are delighted that you had such a memorable experience at ${businessName}.${seoFragment} We can't wait to welcome you back again soon!`;
  } else if (review.starRating === 4) {
    replyBody = `Hi ${reviewer}, thank you for your kind 4-star review of ${businessName}!${seoFragment} Our entire team appreciates your feedback and looks forward to your next visit!`;
  } else if (review.starRating === 3) {
    replyBody = `Dear ${reviewer}, thank you for sharing your experience with us at ${businessName}. We appreciate your constructive feedback as it helps us continually refine our food and service standards. We hope to serve you an even better experience on your next visit.`;
  } else {
    // 1-2 star reviews (empathetic, no keyword stuffing, professional recovery)
    replyBody = `Dear ${reviewer}, thank you for taking the time to write to us. We sincerely apologize that your visit to ${businessName} did not meet your expectations. We take this feedback very seriously. Please reach out to our management directly so we can make this right for you.`;
  }

  const fullReply = `${replyBody} - ${signature}`;

  return {
    replyText: fullReply,
    keywordsUsed,
  };
}
