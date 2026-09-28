export type BusinessCategory =
  | 'RESTAURANT'
  | 'SALON'
  | 'HOTEL'
  | 'RETAIL'
  | 'GYM'
  | 'HEALTHCARE'
  | 'SERVICES'
  | 'OTHER';

export type ReviewTone = 'NATURAL' | 'CASUAL' | 'FORMAL' | 'DETAILED' | 'ENTHUSIASTIC';
export type ReviewLength = 'SHORT' | 'MEDIUM' | 'DETAILED';
export type SupportedLanguage = 'en' | 'hi' | 'hinglish' | 'bn' | 'es' | 'fr' | 'ar';

export interface Business {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  category: BusinessCategory;
  description?: string;
  address?: string;
  phone?: string;
  websiteUrl?: string;
  googleReviewUrl: string;
  logoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessSettings {
  id: string;
  businessId: string;
  defaultTone: ReviewTone;
  defaultLength: ReviewLength;
  defaultLanguage: SupportedLanguage;
  allowToneSelection: boolean;
  allowLanguageSelection: boolean;
  allowLengthSelection: boolean;
  brandPrimaryColor?: string;
  brandAccentColor?: string;
  welcomeMessage?: string;
  thankYouMessage?: string;
  enableDirectGoogleRedirect: boolean;
  minQuestionsRequired: number;
}

export interface ReviewQuestion {
  id: string;
  businessId: string;
  category: BusinessCategory;
  questionText: string;
  questionType: 'CHIPS' | 'TEXT' | 'RATING_EXPERIENCE' | 'YES_NO';
  options: string[];
  placeholderText?: string;
  displayOrder: number;
  isRequired: boolean;
  isActive: boolean;
}

export interface QrCampaign {
  id: string;
  businessId: string;
  name: string;
  code: string;
  qrPayloadUrl: string;
  locationTag?: string;
  scansCount: number;
  sessionsStarted: number;
  reviewsGenerated: number;
  reviewsCopied: number;
  googleClicks: number;
  isActive: boolean;
  createdAt: string;
}

export interface CustomerAnswer {
  questionId: string;
  questionText: string;
  answerText: string;
}

export interface GeneratedReviewResult {
  reviewText: string;
  detectedTone: ReviewTone;
  language: string;
  factsUsed: string[];
  generationCount: number;
  sentiment: 'positive' | 'neutral' | 'mixed' | 'critical';
  confidenceScore: number;
  disclaimer: string;
}

export interface AnalyticsSummary {
  totalScans: number;
  totalSessions: number;
  totalGenerated: number;
  totalCopied: number;
  totalGoogleClicks: number;
  completionRatePercent: number;
}

export interface UserProfile {
  id: string;
  userId: string;
  fullName?: string;
  avatarUrl?: string;
  phone?: string;
  createdAt: string;
}

export interface ReviewSession {
  id: string;
  businessId: string;
  campaignId?: string;
  status: 'STARTED' | 'GENERATED' | 'COPIED' | 'COMPLETED';
  selectedLanguage: string;
  selectedTone: ReviewTone;
  generatedDraft: string;
  customerEditedDraft?: string;
  isCopied: boolean;
  isGoogleClicked: boolean;
  sentiment: 'positive' | 'neutral' | 'mixed' | 'critical';
  createdAt: string;
}

export interface AuditLog {
  id: string;
  businessId: string;
  action: string;
  details: Record<string, any>;
  createdAt: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  monthlyPriceCents: number;
  monthlyReviewLimit: number;
  features: string[];
}
