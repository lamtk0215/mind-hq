/* =========================================================
   Mind.HQ — Cloud-First with Local Fallback Storage Service
   Mode A (no Sync URL): read/write browser localStorage.
   Mode B (Sync URL set): Google Drive is Single Source of Truth,
                          localStorage acts as instant UI cache.
   ========================================================= */

export const GAS_SYNC_URL_KEY = "mindhq_gas_sync_url";

export function safeGetStorage(key) {
  try {
    return window.localStorage ? window.localStorage.getItem(key) : null;
  } catch (_) {
    return null;
  }
}

export function safeSetStorage(key, value) {
  try {
    if (window.localStorage) {
      window.localStorage.setItem(key, value);
      return true;
    }
  } catch (_) {
    // Ignore storage quota or sandbox restrictions
  }
  return false;
}

export function loadJSON(key, fallback) {
  try {
    const raw = safeGetStorage(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (_) {
    return fallback;
  }
}

export function saveJSON(key, data) {
  return safeSetStorage(key, JSON.stringify(data));
}

export function getSyncUrl() {
  return (safeGetStorage(GAS_SYNC_URL_KEY) || "").trim();
}

export function hasCloudSync() {
  const url = getSyncUrl();
  return url.startsWith("https://") || url.startsWith("http://");
}

export async function cloudGet(query = "", timeoutMs = 10000) {
  const base = getSyncUrl();
  if (!base) return null;
  const url = query
    ? `${base}${base.includes("?") ? "&" : "?"}${query}`
    : base;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: "GET", signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function cloudPost(payload, timeoutMs = 10000) {
  const base = getSyncUrl();
  if (!base) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
