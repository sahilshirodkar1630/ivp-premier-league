import { createClient } from '@supabase/supabase-js';
import { createFakeSupabase } from './fakeSupabase.js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Demo mode (VITE_DEMO=1) runs entirely in the browser for rehearsals and automated tests.
export const DEMO = import.meta.env.VITE_DEMO === '1';
export const configured = DEMO || Boolean(url && key);
export const supabase = DEMO ? createFakeSupabase() : configured ? createClient(url, key) : null;
export const ADMIN_EMAIL = DEMO ? 'admin@demo' : import.meta.env.VITE_ADMIN_EMAIL || '';
