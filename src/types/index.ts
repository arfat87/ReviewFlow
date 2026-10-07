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

export type KeywordSource = 'AUTO_EXTRACTED' | 'MANUAL' | 'SUGGESTED';

export interface SearchKeyword {
  id: string;
  businessId: string;
  keyword: string;
  source: KeywordSource;
  occurrences: number;
  isTargetRanking: boolean;
  lastSeenAt: string;
  createdAt: string;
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
  enableNegativeFeedbackShield?: boolean;
  managerAlertEmail?: string;
  managerAlertPhone?: string;
  customStandeeTitle?: string;
  customStandeeSubtitle?: string;
  allowMultiPlatformChoice?: boolean;
  // Auto-Reply & SEO Keyword Boosting
  enableAutoReply?: boolean;
  autoReplyMode?: 'ALL' | 'POSITIVE_ONLY' | 'MIN_4_STARS';
  autoReplyTone?: ReviewTone;
  autoReplyCustomSignature?: string;
  includeSeoKeywordsInReply?: boolean;
  enableInstantCustomerReply?: boolean;
  targetSearchKeywords?: string[];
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
  staffId?: string;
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
  instantOwnerReply?: string;
  instantOwnerReplyAt?: string;
  extractedKeywords?: string[];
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

export type SubscriptionTier = 'FREE' | 'PRO' | 'AGENCY';
export type SubscriptionStatus = 'ACTIVE' | 'PAST_DUE' | 'CANCELLED';

export interface UserSubscription {
  id: string;
  ownerId: string;
  planTier: SubscriptionTier;
  status: SubscriptionStatus;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  currentPeriodEnd?: string;
  monthlyReviewLimit: number;
  monthlyReviewsUsed: number;
  createdAt: string;
  updatedAt: string;
}

export interface PrivateFeedback {
  id: string;
  businessId: string;
  campaignId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  feedbackText: string;
  sentiment: 'critical' | 'mixed';
  status: 'UNRESOLVED' | 'CONTACTED' | 'RESOLVED';
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessStaff {
  id: string;
  businessId: string;
  name: string;
  roleTitle: string;
  email?: string;
  phone?: string;
  isActive: boolean;
  reviewsCount: number;
  positiveReviewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export type ReviewPlatform = 
  | 'GOOGLE' 
  | 'TRIPADVISOR' 
  | 'YELP' 
  | 'FACEBOOK' 
  | 'TRUSTPILOT' 
  | 'ZOMATO'
  | 'OTHER';

export interface ReviewDestination {
  id: string;
  businessId: string;
  platform: ReviewPlatform;
  platformName: string;
  reviewUrl: string;
  iconName?: string;
  isPrimary: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
}

export interface SyncedReview {
  id: string;
  businessId: string;
  platform: ReviewPlatform;
  externalReviewId: string;
  reviewerName: string;
  reviewerAvatarUrl?: string;
  starRating: number;
  comment: string;
  reviewDate: string;
  replyComment?: string;
  replyDate?: string;
  replyStatus: 'PENDING_REPLY' | 'REPLIED' | 'DISMISSED';
  isAutoReplied?: boolean;
  replyKeywordsUsed?: string[];
  sentiment: 'positive' | 'neutral' | 'mixed' | 'critical';
  createdAt: string;
  updatedAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title?: string;
  message: string;
  durationMs?: number;
}

