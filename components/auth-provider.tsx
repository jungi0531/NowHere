"use client";

import { useEffect, useSyncExternalStore } from "react";
import { isDemoMode } from "@/lib/config";
import {
  adoptSessionOwner,
  enterDemo,
  getDemoUserServerSnapshot,
  leaveDemo,
  readDemoUserId,
  subscribeDemoUser,
  subscribeTimer,
  writePending,
  writeTimer,
} from "@/lib/persist";
import { clearSessionCache, refreshSessions } from "@/lib/session-cache";
import { createSupabaseBrowser } from "@/lib/supabase/browser";
import { armTimer } from "@/lib/timer-engine";

type SupabaseUser = string | null | undefined;

let supabaseUser: SupabaseUser = undefined;
const supabaseListeners = new Set<() => void>();

function emitSupabase() {
  supabaseListeners.forEach((listener) => listener());
}

function subscribeSupabase(listener: () => void) {
  supabaseListeners.add(listener);
  return () => supabaseListeners.delete(listener);
}

function getSupabaseUser() {
  return supabaseUser;
}

function getSupabaseServerUser(): SupabaseUser {
  return undefined;
}

function setSupabaseUser(next: SupabaseUser) {
  supabaseUser = next;
  emitSupabase();
}

export function useAuth() {
  const demo = isDemoMode();
  const demoUserId = useSyncExternalStore(subscribeDemoUser, readDemoUserId, getDemoUserServerSnapshot);
  const remoteUserId = useSyncExternalStore(subscribeSupabase, getSupabaseUser, getSupabaseServerUser);
  const userId = demo ? demoUserId : (remoteUserId ?? null);
  const ready = demo ? true : remoteUserId !== undefined;

  return {
    demo,
    ready,
    userId: ready ? userId : null,
  };
}

async function signInWithGoogle() {
  const supabase = createSupabaseBrowser();
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error) {
    console.error(error);
    return "로그인하지 못했어요. 잠시 후 다시 시도해 주세요.";
  }
  return null;
}

export async function signOut() {
  writeTimer(null);
  writePending(null);
  clearSessionCache();
  if (isDemoMode()) {
    leaveDemo();
    return;
  }
  const supabase = createSupabaseBrowser();
  await supabase.auth.signOut();
}

export const authActions = {
  enterDemo,
  signInWithGoogle,
  signOut,
};

export function AuthBridge() {
  const demo = isDemoMode();
  const auth = useAuth();

  useEffect(() => {
    if (demo) return;
    const supabase = createSupabaseBrowser();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSupabaseUser(session?.user?.id ?? null);
    });
    return () => subscription.unsubscribe();
  }, [demo]);

  useEffect(() => {
    if (!auth.ready) return;
    adoptSessionOwner(auth.userId);
    if (!auth.userId) {
      clearSessionCache();
      return;
    }
    void refreshSessions();
  }, [auth.ready, auth.userId]);

  useEffect(() => {
    armTimer();
    const unsubscribe = subscribeTimer(() => {
      armTimer();
    });
    return () => {
      unsubscribe();
    };
  }, []);

  return null;
}
