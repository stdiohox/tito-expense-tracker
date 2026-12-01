import 'expo-sqlite/localStorage/install';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

/*
 * The Supabase client (Phase 2B), set up as Expo's guide describes
 * (https://docs.expo.dev/guides/using-supabase/): the session is kept with expo-sqlite's
 * localStorage so it survives restarts, tokens refresh on their own, and on phones the refresh loop
 * runs only while the app is in the foreground.
 *
 * The URL and the publishable key come from .env.local (EXPO_PUBLIC_SUPABASE_URL and
 * EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY). Both are meant to ship in the app: Row Level Security on
 * every table keeps each account to its own rows. Never put a secret or service-role key here.
 * Without them, `supabase` is null and the app keeps working on the device only.
 */

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: localStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      })
    : null;

export const isSupabaseConfigured = supabase !== null;

if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
