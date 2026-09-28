export type BusinessCategory =
  | 'RESTAURANT'
  | 'SALON'
  | 'HOTEL'
  | 'RETAIL'
  | 'GYM'
  | 'HEALTHCARE'
  | 'SERVICES'
  | 'AUTOMOTIVE'
  | 'OTHER';

export type ReviewTone = 'NATURAL' | 'CASUAL' | 'FORMAL' | 'DETAILED' | 'ENTHUSIASTIC';
export type ReviewLength = 'SHORT' | 'MEDIUM' | 'DETAILED';
export type SupportedLanguage = 'en' | 'hi' | 'hinglish' | 'bn' | 'es' | 'fr' | 'ar';

export type RewriteOption = 'shorter' | 'natural' | 'friendlier' | 'detailed' | 'retry';

export type GoogleConnectionStatus =
  | 'CONNECTED'
  | 'DISCONNECTED'
  | 'REVOKED'
  | 'EXPIRED'
  | 'NEEDS_ATTENTION';

export interface GoogleBusinessAccount {
  name: string; // e.g. "accounts/10839201938"
  accountName: string; // e.g. "Farhan Hospitality LLC"
  type: 'PERSONAL' | 'LOCATION_GROUP' | 'USER_GROUP' | 'ORGANIZATION';
  role?: string;
  verificationState?: string;
}

export interface GoogleBusinessLocation {
  name: string; // e.g. "locations/2938472910"
  title: string; // e.g. "Limra Restaurant & Cafe"
  storeCode?: string;
  primaryCategory?: string;
  addressLines?: string[];
  locality?: string; // city
  administrativeArea?: string; // state
  postalCode?: string;
  country?: string;
  formattedAddress?: string;
  primaryPhone?: string;
  websiteUri?: string;
  placeId?: string;
  openStatus?: 'OPEN' | 'CLOSED_TEMPORARILY' | 'CLOSED_PERMANENTLY';
  googleReviewUrl?: string;
  isConnected?: boolean;
  connectedBusinessId?: string;
}

export interface GoogleOAuthConnection {
  id: string;
  ownerId: string;
  googleAccountId?: string;
  googleAccountEmail?: string;
  connectionStatus: GoogleConnectionStatus;
  scopes: string[];
  connectedAt: string;
  lastSyncedAt?: string;
}

export type OnboardingStep =
  | 'CONNECT_GOOGLE'
  | 'SELECT_BUSINESS'
  | 'CONFIRM_IMPORT'
  | 'SETUP_QUESTIONS'
  | 'CREATE_FIRST_QR'
  | 'COMPLETED';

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
  googleAccountResourceName?: string;
  googleLocationResourceName?: string;
  googlePlaceId?: string;
  googleConnectedAt?: string;
  googleConnectionStatus?: GoogleConnectionStatus;
  googleLastSyncedAt?: string;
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

export interface QuestionPreset {
  id: string;
  category: BusinessCategory;
  categoryLabel: string;
  iconName: string;
  description: string;
  questions: Array<{
    questionText: string;
    questionType: 'CHIPS' | 'TEXT';
    options: string[];
    placeholderText?: string;
    isRequired: boolean;
  }>;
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
  questionsCompleted?: number;
  factsConfirmed?: number;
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
  totalQuestionsCompleted: number;
  totalFactsConfirmed: number;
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

export type ReviewSessionStatus =
  | 'STARTED'
  | 'QUESTIONS_COMPLETED'
  | 'FACTS_CONFIRMED'
  | 'GENERATED'
  | 'COPIED'
  | 'COMPLETED';

export interface ReviewSession {
  id: string;
  businessId: string;
  campaignId?: string;
  status: ReviewSessionStatus;
  selectedLanguage: string;
  selectedTone: ReviewTone;
  generatedDraft: string;
  customerEditedDraft?: string;
  isCopied: boolean;
  isGoogleClicked: boolean;
  sentiment: 'positive' | 'neutral' | 'mixed' | 'critical';
  factsUsed?: string[];
  factsConfirmed?: boolean;
  factsConfirmedAt?: string;
  draftGeneratedAt?: string;
  copiedAt?: string;
  googleClickedAt?: string;
  regenerationCount?: number;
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

