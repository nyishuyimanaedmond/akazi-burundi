"use client";

import { createBrowserClient } from "@supabase/ssr";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://jlhtppgjcobbpxtzzyyl.supabase.co";

const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "sb_publishable__xwG1qR1NnvIkhfWmvlxhQ_6Af8I7_j";

export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
}