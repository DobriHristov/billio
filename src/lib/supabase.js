import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";

// SecureStore is limited to ~2KB per value, so long session tokens are split into chunks.
const CHUNK = 1800;
const SecureStorage = {
  async getItem(key) {
    const count = await SecureStore.getItemAsync(`${key}_n`);
    if (!count) return null;
    let out = "";
    for (let i = 0; i < Number(count); i++) {
      out += (await SecureStore.getItemAsync(`${key}_${i}`)) ?? "";
    }
    return out;
  },
  async setItem(key, value) {
    const parts = value.match(new RegExp(`.{1,${CHUNK}}`, "gs")) ?? [];
    for (let i = 0; i < parts.length; i++) {
      await SecureStore.setItemAsync(`${key}_${i}`, parts[i]);
    }
    await SecureStore.setItemAsync(`${key}_n`, String(parts.length));
  },
  async removeItem(key) {
    const count = await SecureStore.getItemAsync(`${key}_n`);
    for (let i = 0; i < Number(count ?? 0); i++) {
      await SecureStore.deleteItemAsync(`${key}_${i}`);
    }
    await SecureStore.deleteItemAsync(`${key}_n`);
  },
};

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.warn(
    "Липсват EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY в .env",
  );
}

export const STORAGE_KEY = `sb-${url.replace(/^https?:\/\//, "").split(".")[0]}-auth-token`;

/** Last saved login on the phone — used when there's no internet and the token can't be refreshed. */
export async function readStoredSession() {
  try {
    const raw = await SecureStorage.getItem(STORAGE_KEY);
    const s = raw ? JSON.parse(raw) : null;
    return s?.user ? s : (s?.currentSession ?? null);
  } catch {
    return null;
  }
}

// Give up after 10 s so a weak/no signal falls back to the saved copy quickly.
const fetchWithTimeout = (input, init = {}) => {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 10000);
  return fetch(input, { ...init, signal: init.signal ?? ctrl.signal }).finally(
    () => clearTimeout(t),
  );
};

export const supabase = createClient(
  url ?? "http://localhost",
  anonKey ?? "missing",
  {
    global: { fetch: fetchWithTimeout },
    auth: {
      storage: SecureStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      storageKey: STORAGE_KEY,
    },
  },
);
