"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User, SupabaseClient } from "@supabase/supabase-js";

interface Profile {
  id: string;
  organization_id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: string;
  permissions: Record<string, boolean> | null;
}

// Singleton client so it's not recreated on every render
let _supabase: SupabaseClient | null = null;
function getSupabase() {
  if (!_supabase) _supabase = createClient();
  return _supabase;
}
function resetSupabase() {
  _supabase = null;
}

// Fetch profile from server API (uses service role, bypasses RLS)
async function fetchProfile(): Promise<Profile | null> {
  try {
    const res = await fetch("/api/v1/auth/me", {
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.profile ?? null;
  } catch {
    return null;
  }
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const signingOut = useRef(false);
  const supabase = getSupabase();

  useEffect(() => {
    let cancelled = false;

    const getUser = async () => {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (cancelled) return;

        if (error || !user) {
          setUser(null);
          setProfile(null);
          setLoading(false);
          return;
        }

        setUser(user);

        // Fetch profile via server API (bypasses RLS)
        const profileData = await fetchProfile();
        if (!cancelled && profileData) {
          setProfile(profileData);
        }
      } catch {
        if (!cancelled) {
          setUser(null);
          setProfile(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    getUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (cancelled || signingOut.current) return;
      setUser(session?.user ?? null);
      if (session?.user) {
        const profileData = await fetchProfile();
        if (!cancelled && profileData) {
          setProfile(profileData);
        }
      } else {
        setProfile(null);
      }
    });

    // Safety timeout - never stay loading for more than 5 seconds
    const timeout = setTimeout(() => {
      if (!cancelled) {
        setLoading(false);
      }
    }, 5000);

    return () => {
      cancelled = true;
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  const signOut = useCallback(() => {
    signingOut.current = true;

    // 1. Immediately clear all Supabase cookies on the client (synchronous)
    document.cookie.split(";").forEach((c) => {
      const name = c.split("=")[0].trim();
      if (name.startsWith("sb-") || name.includes("supabase") || name.includes("auth-token")) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${window.location.hostname}`;
      }
    });

    // 2. Clear localStorage Supabase keys
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith("sb-") || key.includes("supabase")) {
        localStorage.removeItem(key);
      }
    });

    // 3. Fire-and-forget: tell Supabase and the server to clean up (don't await)
    supabase.auth.signOut({ scope: "global" }).catch(() => {});
    fetch("/api/v1/auth/signout", { method: "POST" }).catch(() => {});

    // 4. Reset singleton so next login gets a fresh client
    resetSupabase();

    // 5. Hard navigate to login page immediately
    window.location.href = "/login";
  }, [supabase]);

  return { user, profile, loading, signOut, supabase };
}
