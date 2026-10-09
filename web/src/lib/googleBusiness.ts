import type { 
  GoogleBusinessAccount, 
  GoogleBusinessLocation, 
  BusinessCategory
} from '../types/index.ts';


import { supabase, isSupabaseConfigured, isLocalFallbackAllowed, isProduction } from './supabase.ts';
import { generateSecureUuid } from './validation.ts';

const OAUTH_STATE_KEY = 'reviewflow_oauth_state';
const DEV_GOOGLE_CONNECTED_KEY = 'reviewflow_dev_google_connected';

// Official Primary Google Business Profile Management Scope
export const GOOGLE_BUSINESS_SCOPE = 'https://www.googleapis.com/auth/business.manage';

// -----------------------------------------------------------------------------
// 1. OAUTH INITIATION & CSRF STATE PROTECTION
// -----------------------------------------------------------------------------

export function generateOAuthState(): string {
  const state = `rf_${generateSecureUuid()}_${Date.now()}`;
  try {
    sessionStorage.setItem(OAUTH_STATE_KEY, state);
  } catch {
    // SessionStorage restricted
  }
  return state;
}

export function verifyOAuthState(returnedState: string | null): boolean {
  if (!returnedState) return false;
  let savedState: string | null = null;
  try {
    savedState = sessionStorage.getItem(OAUTH_STATE_KEY);
    sessionStorage.removeItem(OAUTH_STATE_KEY);
  } catch {
    return false;
  }
  return savedState !== null && savedState === returnedState;
}

export async function initiateGoogleBusinessOAuth(options?: { 
  redirectPath?: string;
  isSignUp?: boolean;
}): Promise<{ url?: string; isSimulated?: boolean }> {
  const state = generateOAuthState();
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const redirectTarget = options?.redirectPath || '/auth/google-callback';
  const callbackUrl = `${origin}${redirectTarget}`;

  // If Supabase is configured, use official Supabase OAuth with Google Business Profile Scope
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        scopes: GOOGLE_BUSINESS_SCOPE,
        redirectTo: callbackUrl,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
          state: state,
        },
      },
    });

    if (error) {
      throw new Error(`Failed to initiate Google OAuth: ${error.message}`);
    }

    if (data?.url) {
      window.location.href = data.url;
      return { url: data.url };
    }
  }

  // Development Fallback Simulator (Never permitted in production)
  if (isProduction) {
    throw new Error('Google OAuth credentials are required in production mode. Please configure VITE_SUPABASE_URL and Google Cloud OAuth credentials.');
  }

  if (isLocalFallbackAllowed) {
    // Record simulated connection state for dev testing
    sessionStorage.setItem(DEV_GOOGLE_CONNECTED_KEY, 'true');
    const simulatedUrl = `${callbackUrl}?state=${encodeURIComponent(state)}&simulated=true`;
    window.location.href = simulatedUrl;
    return { url: simulatedUrl, isSimulated: true };
  }

  throw new Error('Google OAuth is not configured in this environment.');
}

// -----------------------------------------------------------------------------
// 2. DISCOVER GOOGLE BUSINESS PROFILE ACCOUNTS
// -----------------------------------------------------------------------------

export async function fetchGoogleAccounts(): Promise<GoogleBusinessAccount[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.functions.invoke('google-business', {
      body: { action: 'get-accounts' },
    });

    if (error) {
      throw new Error(error.message || 'Failed to retrieve Google Business Profile accounts.');
    }

    if (data && Array.isArray(data.accounts)) {
      return data.accounts.map((acc: any) => ({
        name: acc.name,
        accountName: acc.accountName || acc.name,
        type: acc.type || 'PERSONAL',
        role: acc.role,
        verificationState: acc.verificationState,
      }));
    }
  }

  if (isLocalFallbackAllowed) {
    // Development Mock Accounts
    return [
      {
        name: 'accounts/109283746192',
        accountName: 'Farhan Hospitality & Dining Group',
        type: 'PERSONAL',
        role: 'OWNER',
        verificationState: 'VERIFIED',
      },
      {
        name: 'accounts/209384756182',
        accountName: 'City Center Retail & Services',
        type: 'LOCATION_GROUP',
        role: 'MANAGER',
        verificationState: 'VERIFIED',
      },
    ];
  }

  throw new Error('Supabase connection required to fetch Google accounts.');
}

// -----------------------------------------------------------------------------
// 3. DISCOVER GOOGLE BUSINESS PROFILE LOCATIONS
// -----------------------------------------------------------------------------

export async function fetchGoogleLocations(accountName: string): Promise<GoogleBusinessLocation[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.functions.invoke('google-business', {
      body: { action: 'get-locations', accountName },
    });

    if (error) {
      throw new Error(error.message || 'Failed to retrieve Google locations.');
    }

    if (data && Array.isArray(data.locations)) {
      return data.locations as GoogleBusinessLocation[];
    }
  }

  if (isLocalFallbackAllowed) {
    // Development Mock Locations for local testing
    if (accountName.includes('209384756182')) {
      return [
        {
          name: 'locations/loc_retail_001',
          title: 'Farhan Fashion & Lifestyle Boutique',
          storeCode: 'BOUTIQUE-01',
          primaryCategory: 'Clothing store',
          addressLines: ['Shop 12, City Promenade'],
          locality: 'Central Market',
          administrativeArea: 'CA',
          postalCode: '90210',
          formattedAddress: 'Shop 12, City Promenade, Central Market, CA 90210',
          primaryPhone: '+1 (555) 345-6789',
          websiteUri: 'https://farhanfashion.example.com',
          placeId: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
          openStatus: 'OPEN',
          googleReviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4',
        },
      ];
    }

    return [
      {
        name: 'locations/loc_limra_001',
        title: 'Limra Restaurant & Cafe',
        storeCode: 'LIMRA-MAIN',
        primaryCategory: 'Restaurant',
        addressLines: ['42 Main Boulevard'],
        locality: 'Central District',
        administrativeArea: 'NY',
        postalCode: '10001',
        formattedAddress: '42 Main Boulevard, Central District, NY 10001',
        primaryPhone: '+1 (555) 234-5678',
        websiteUri: 'https://limrarestaurant.example.com',
        placeId: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
        openStatus: 'OPEN',
        googleReviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4',
      },
      {
        name: 'locations/loc_limra_002',
        title: 'Limra Express & Takeaway - Branch 2',
        storeCode: 'LIMRA-EXPRESS',
        primaryCategory: 'Fast food restaurant',
        addressLines: ['88 Market Street', 'Food Court Bay 3'],
        locality: 'West Terminal',
        administrativeArea: 'NY',
        postalCode: '10002',
        formattedAddress: '88 Market Street, Food Court Bay 3, West Terminal, NY 10002',
        primaryPhone: '+1 (555) 987-6543',
        websiteUri: 'https://limraexpress.example.com',
        placeId: 'ChIJa9b_tDeuEmsRUsoyG83frZ9',
        openStatus: 'OPEN',
        googleReviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJa9b_tDeuEmsRUsoyG83frZ9',
      },
    ];
  }

  throw new Error('Supabase connection required to fetch Google locations.');
}

// -----------------------------------------------------------------------------
// 4. DISCONNECT GOOGLE BUSINESS PROFILE
// -----------------------------------------------------------------------------

export async function disconnectGoogleBusiness(businessId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.functions.invoke('google-business', {
      body: { action: 'disconnect', businessId },
    });

    if (error) {
      throw new Error(error.message || 'Failed to disconnect Google Business Profile.');
    }
    return;
  }

  if (isLocalFallbackAllowed) {
    sessionStorage.removeItem(DEV_GOOGLE_CONNECTED_KEY);
    return;
  }

  throw new Error('Supabase connection required to disconnect Google Business Profile.');
}

// -----------------------------------------------------------------------------
// 5. HELPER: GENERATE VERIFIED GOOGLE REVIEW URL FROM PLACE ID
// -----------------------------------------------------------------------------

export function generateGoogleReviewUrl(placeId?: string): string {
  if (!placeId) {
    return 'https://search.google.com/local/writereview';
  }
  return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
}

// -----------------------------------------------------------------------------
// 6. HELPER: MAP GOOGLE CATEGORY TO REVIEWFLOW BUSINESSCATEGORY
// -----------------------------------------------------------------------------

export function mapGoogleCategoryToBusinessCategory(googleCategory?: string): BusinessCategory {
  if (!googleCategory) return 'OTHER';
  const cat = googleCategory.toLowerCase();

  // Check Salon / Barber / Spa first to avoid 'bar' in 'barber' matching restaurant bar
  if (
    cat.includes('salon') || 
    cat.includes('barber') || 
    cat.includes('spa') || 
    cat.includes('beauty') || 
    cat.includes('hair') || 
    cat.includes('nail')
  ) {
    return 'SALON';
  }

  // Restaurant & Dining (word boundary for bar)
  if (
    cat.includes('restaurant') || 
    cat.includes('cafe') || 
    cat.includes('food') || 
    cat.includes('dining') || 
    cat.includes('bistro') || 
    cat.includes('bakery') || 
    /\bbar\b/.test(cat) || 
    cat.includes('pub')
  ) {
    return 'RESTAURANT';
  }

  if (cat.includes('hotel') || cat.includes('resort') || cat.includes('motel') || cat.includes('inn') || cat.includes('stay') || cat.includes('hostel') || cat.includes('lodging')) return 'HOTEL';
  if (cat.includes('store') || cat.includes('shop') || cat.includes('retail') || cat.includes('boutique') || cat.includes('market') || cat.includes('supermarket')) return 'RETAIL';
  if (cat.includes('gym') || cat.includes('fitness') || cat.includes('yoga') || cat.includes('crossfit') || cat.includes('workout')) return 'GYM';
  if (cat.includes('health') || cat.includes('clinic') || cat.includes('doctor') || cat.includes('dental') || cat.includes('dentist') || cat.includes('hospital') || cat.includes('pharmacy')) return 'HEALTHCARE';
  if (cat.includes('auto') || cat.includes('car') || cat.includes('mechanic') || cat.includes('repair') || cat.includes('tire') || cat.includes('garage')) return 'AUTOMOTIVE';
  if (cat.includes('service') || cat.includes('agency') || cat.includes('clean') || cat.includes('plumb') || cat.includes('electric') || cat.includes('contractor') || cat.includes('consult')) return 'SERVICES';
  return 'OTHER';
}


