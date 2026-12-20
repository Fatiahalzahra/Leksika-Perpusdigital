// Integrasi Spotify (OAuth Authorization Code + PKCE, tanpa client secret).
// Syarat: Client ID dari Spotify Developer App milikmu (developer.spotify.com/dashboard).

const TOKEN_KEY = "leksika-spotify-token";
const VERIFIER_KEY = "leksika-spotify-verifier";
const RETURN_KEY = "leksika-spotify-return";
const CLIENT_ID_KEY = "leksika-spotify-client-id";

export const SPOTIFY_SCOPES = [
  "streaming",
  "user-read-email",
  "user-read-private",
  "user-read-playback-state",
  "user-modify-playback-state",
  "playlist-read-private",
  "playlist-read-collaborative",
  "user-library-read",
].join(" ");

export interface SpotifyToken {
  access_token: string;
  refresh_token?: string;
  expires_at: number;
  token_type?: string;
}

export function getSpotifyRedirectUri(): string {
  return `${window.location.origin}/spotify-callback`;
}

export function getSpotifyClientId(): string {
  return ((import.meta.env as any).VITE_SPOTIFY_CLIENT_ID as string) || localStorage.getItem(CLIENT_ID_KEY) || "";
}

export function setSpotifyClientId(id: string) {
  localStorage.setItem(CLIENT_ID_KEY, id.trim());
}

function randomString(len: number): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => chars[b % chars.length]).join("");
}

function base64UrlEncode(bytes: Uint8Array): string {
  let str = "";
  bytes.forEach((b) => {
    str += String.fromCharCode(b);
  });
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function makeChallenge(verifier: string): Promise<{ challenge: string; method: "S256" | "plain" }> {
  try {
    if (crypto.subtle) {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
      return { challenge: base64UrlEncode(new Uint8Array(digest)), method: "S256" };
    }
  } catch {
    /* lanjut ke plain (mis. akses via http IP) */
  }
  return { challenge: verifier, method: "plain" };
}

export async function beginSpotifyLogin(): Promise<{ ok: boolean; error?: string }> {
  const clientId = getSpotifyClientId();
  if (!clientId) return { ok: false, error: "Client ID Spotify belum diisi." };
  const verifier = randomString(64);
  localStorage.setItem(VERIFIER_KEY, verifier);
  sessionStorage.setItem(RETURN_KEY, window.location.pathname || "/");
  const { challenge, method } = await makeChallenge(verifier);
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: getSpotifyRedirectUri(),
    scope: SPOTIFY_SCOPES,
    code_challenge_method: method,
    code_challenge: challenge,
    state: randomString(12),
  });
  window.location.assign(`https://accounts.spotify.com/authorize?${params.toString()}`);
  return { ok: true };
}

export function takeReturnPath(): string {
  const p = sessionStorage.getItem(RETURN_KEY) || "/";
  sessionStorage.removeItem(RETURN_KEY);
  return p;
}

export async function completeSpotifyLogin(code: string): Promise<{ ok: boolean; error?: string }> {
  const clientId = getSpotifyClientId();
  const verifier = localStorage.getItem(VERIFIER_KEY) || "";
  if (!clientId || !verifier) {
    return { ok: false, error: "Sesi login Spotify tidak lengkap. Coba hubungkan ulang." };
  }
  try {
    const res = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        grant_type: "authorization_code",
        code,
        redirect_uri: getSpotifyRedirectUri(),
        code_verifier: verifier,
      }).toString(),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data?.error_description || data?.error || "Gagal menukar kode Spotify." };
    }
    saveToken({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + (data.expires_in || 3600) * 1000,
      token_type: data.token_type,
    });
    localStorage.removeItem(VERIFIER_KEY);
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Gagal menghubungi Spotify." };
  }
}

export function saveToken(t: SpotifyToken) {
  localStorage.setItem(TOKEN_KEY, JSON.stringify(t));
}

export function getToken(): SpotifyToken | null {
  try {
    return JSON.parse(localStorage.getItem(TOKEN_KEY) || "null");
  } catch {
    return null;
  }
}

export function disconnectSpotify() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(VERIFIER_KEY);
}

export async function getAccessToken(): Promise<string | null> {
  const t = getToken();
  if (!t) return null;
  if (Date.now() < t.expires_at - 60000) return t.access_token;
  if (!t.refresh_token) return null;
  try {
    const res = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: getSpotifyClientId(),
        grant_type: "refresh_token",
        refresh_token: t.refresh_token,
      }).toString(),
    });
    const data = await res.json();
    if (!res.ok) {
      disconnectSpotify();
      return null;
    }
    const next: SpotifyToken = {
      ...t,
      access_token: data.access_token,
      expires_at: Date.now() + (data.expires_in || 3600) * 1000,
      refresh_token: data.refresh_token || t.refresh_token,
    };
    saveToken(next);
    return next.access_token;
  } catch {
    return null;
  }
}

export async function spotifyApi<T = any>(
  path: string,
  init: RequestInit = {}
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const token = await getAccessToken();
  if (!token) return { ok: false, status: 401, error: "Belum terhubung ke Spotify." };
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    ...(init.body ? { "Content-Type": "application/json" } : {}),
    ...((init.headers as Record<string, string>) || {}),
  };
  const res = await fetch(`https://api.spotify.com/v1${path}`, { ...init, headers });
  if (res.status === 204) return { ok: true, status: 204 };
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    /* body kosong */
  }
  if (!res.ok) {
    return { ok: false, status: res.status, error: data?.error?.message || `Spotify error (${res.status})` };
  }
  return { ok: true, status: res.status, data };
}

export async function getSpotifyMe() {
  return spotifyApi<{ display_name?: string; id: string; product?: string }>("/me");
}

export async function playOnSpotify(contextUri: string, deviceId?: string) {
  const q = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : "";
  return spotifyApi(`/me/player/play${q}`, {
    method: "PUT",
    body: JSON.stringify({ context_uri: contextUri }),
  });
}

export async function getSpotifyDevices() {
  return spotifyApi<{ devices: any[] }>("/me/player/devices");
}

export async function transferToDevice(deviceId: string) {
  return spotifyApi("/me/player", {
    method: "PUT",
    body: JSON.stringify({ device_ids: [deviceId], play: true }),
  });
}
