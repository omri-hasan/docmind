"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { VaultRecord } from "@/lib/vault/crypto";
import { loadVault } from "@/lib/vault/store";

/** Lock the vault after this long without any user activity. */
export const AUTO_LOCK_MINUTES = 15;

export type VaultState =
  | { status: "loading" }
  | { status: "error"; error: unknown }
  | { status: "setup"; userId: string }
  | { status: "locked"; userId: string; record: VaultRecord }
  | { status: "unlocked"; userId: string; record: VaultRecord; key: CryptoKey };

type VaultContextValue = {
  state: VaultState;
  reload: () => void;
  unlocked: (record: VaultRecord, key: CryptoKey) => void;
  lock: () => void;
};

const VaultContext = createContext<VaultContextValue | null>(null);

// Holds the vault state for the signed-in part of the app. The unlocked key
// lives only in memory: it is gone on lock, sign-out, reload or closing the tab.
export function VaultProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<VaultState>({ status: "loading" });

  const fetchVault = useCallback(() => {
    loadVault().then(
      ({ userId, record }) =>
        setState(record ? { status: "locked", userId, record } : { status: "setup", userId }),
      (error) => setState({ status: "error", error }),
    );
  }, []);

  useEffect(() => {
    fetchVault();
  }, [fetchVault]);

  const reload = useCallback(() => {
    setState({ status: "loading" });
    fetchVault();
  }, [fetchVault]);

  const unlocked = useCallback((record: VaultRecord, key: CryptoKey) => {
    setState((s) =>
      "userId" in s ? { status: "unlocked", userId: s.userId, record, key } : s,
    );
  }, []);

  const lock = useCallback(() => {
    setState((s) =>
      s.status === "unlocked" ? { status: "locked", userId: s.userId, record: s.record } : s,
    );
  }, []);

  // Auto-lock after a period without keyboard, mouse or touch activity.
  const isUnlocked = state.status === "unlocked";
  useEffect(() => {
    if (!isUnlocked) return;
    let lastActivity = Date.now();
    const touch = () => (lastActivity = Date.now());
    const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const timer = window.setInterval(() => {
      if (Date.now() - lastActivity > AUTO_LOCK_MINUTES * 60_000) lock();
    }, 30_000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, touch));
      window.clearInterval(timer);
    };
  }, [isUnlocked, lock]);

  const value = useMemo(() => ({ state, reload, unlocked, lock }), [state, reload, unlocked, lock]);
  return <VaultContext value={value}>{children}</VaultContext>;
}

export function useVaultContext() {
  const ctx = useContext(VaultContext);
  if (!ctx) throw new Error("useVaultContext must be used inside VaultProvider");
  return ctx;
}

/**
 * The unlocked vault key, for encrypting and decrypting user data.
 * Only call this inside <VaultGate>, which renders its children only when unlocked.
 */
export function useVault() {
  const { state, lock } = useVaultContext();
  if (state.status !== "unlocked") throw new Error("useVault called while the vault is locked");
  return { key: state.key, userId: state.userId, lock };
}
