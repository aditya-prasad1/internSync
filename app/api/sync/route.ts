import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { ApplicationSyncService } from "@/lib/sync";
import { GmailHttpClient } from "@/lib/gmail";
import { BasicEmailParser } from "@/lib/parser";
import { GeminiHttpExtractor } from "@/lib/gemini";
import { SupabaseApplicationRepository } from "@/lib/supabase";
import { getValidGoogleAccessToken } from "@/lib/google-oauth";

export const POST = auth(async (req) => {
  try {
    const userId = req.auth?.user?.id;

    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const accessToken = await getValidGoogleAccessToken(userId);
    const service = new ApplicationSyncService(
      userId,
      new GmailHttpClient(accessToken),
      new BasicEmailParser(),
      new GeminiHttpExtractor(),
      new SupabaseApplicationRepository(userId)
    );

    const summary = await service.sync();

    return NextResponse.json(summary);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to sync applications" },
      { status: 500 }
    );
  }
});