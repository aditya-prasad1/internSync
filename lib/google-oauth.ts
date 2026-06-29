import { createSupabaseAdminClient } from "./supabase";

interface GoogleAccountRow {
  access_token: string | null;
  refresh_token: string | null;
  expires_at: number | null;
}

async function refreshGoogleAccessToken(refreshToken: string) {
  if (!process.env.AUTH_GOOGLE_ID || !process.env.AUTH_GOOGLE_SECRET) {
    throw new Error("AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET are required.");
  }

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      client_id: process.env.AUTH_GOOGLE_ID,
      client_secret: process.env.AUTH_GOOGLE_SECRET,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to refresh Google access token: ${response.status} ${response.statusText}`);
  }

  const payload = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
    refresh_token?: string;
  };

  if (!payload.access_token || !payload.expires_in) {
    throw new Error("Google token refresh response was missing access_token or expires_in.");
  }

  return {
    accessToken: payload.access_token,
    expiresAt: Math.floor(Date.now() / 1000) + payload.expires_in,
    refreshToken: payload.refresh_token ?? refreshToken,
  };
}

export async function getValidGoogleAccessToken(userId: string): Promise<string> {
  const supabase = createSupabaseAdminClient("next_auth");
  const { data, error } = await supabase
    .from("accounts")
    .select("access_token, refresh_token, expires_at")
    .eq("userId", userId)
    .eq("provider", "google")
    .maybeSingle<GoogleAccountRow>();

  if (error) {
    throw new Error(`Failed to load Google account: ${error.message}`);
  }

  if (!data) {
    throw new Error("No Google account is linked to the current user.");
  }

  if (data.access_token && data.expires_at && data.expires_at * 1000 > Date.now()) {
    return data.access_token;
  }

  if (!data.refresh_token) {
    throw new Error("No refresh token is stored for the current Google account.");
  }

  const refreshed = await refreshGoogleAccessToken(data.refresh_token);

  const { error: updateError } = await supabase
    .from("accounts")
    .update({
      access_token: refreshed.accessToken,
      expires_at: refreshed.expiresAt,
      refresh_token: refreshed.refreshToken,
    })
    .eq("userId", userId)
    .eq("provider", "google");

  if (updateError) {
    throw new Error(`Failed to persist refreshed Google tokens: ${updateError.message}`);
  }

  return refreshed.accessToken;
}