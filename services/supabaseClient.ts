import { createClient, User } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Get the authenticated user ID. Falls back to device ID if not authenticated.
 */
export const getUserId = async (): Promise<string> => {
  if (supabase) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      return user.id;
    }
  }
  // Fallback to device ID for offline/demo mode
  return getDeviceId();
};

/**
 * Get the current authenticated user.
 */
export const getCurrentUser = async (): Promise<User | null> => {
  if (supabase) {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  }
  return null;
};

/**
 * Helper to get a consistent Device ID for fallback.
 * Used when not authenticated.
 */
export const getDeviceId = (): string => {
  let id = localStorage.getItem('smart_pantry_device_id');
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36);
    localStorage.setItem('smart_pantry_device_id', id);
  }
  return id;
};
