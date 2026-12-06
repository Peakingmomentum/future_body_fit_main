// DEMO BRANCH: the real Supabase client is replaced by an in-browser mock so the
// public sample app runs with zero backend (no database, auth, storage or AI calls).
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { mockSupabase } from '@/demo/mockSupabase';

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = mockSupabase as unknown as SupabaseClient<Database>;
