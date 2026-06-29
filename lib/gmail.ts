import type { GmailMessage, GmailSyncPort } from "./pipeline";

interface GmailListResponse {
  messages?: Array<{ id?: string }>;
}

interface GmailApiPayload {
  id?: string;
  threadId?: string;
  internalDate?: string;
  payload?: {
    headers?: Array<{ name?: string; value?: string }>;
    body?: { data?: string };
    parts?: Array<{
      mimeType?: string;
      body?: { data?: string };
      parts?: Array<{ mimeType?: string; body?: { data?: string } }>;
    }>;
  };
}

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(normalized, "base64").toString("utf8");
}

function decodeHeader(headers: GmailApiPayload["payload"]["headers"] | undefined, name: string): string | undefined {
  return headers?.find((header) => header.name?.toLowerCase() === name.toLowerCase())?.value;
}

function extractBody(payload?: GmailApiPayload["payload"]): string {
  if (!payload) {
    return "";
  }

  const textPart = payload.parts?.find((part) => part.mimeType === "text/plain" && part.body?.data);
  if (textPart?.body?.data) {
    return decodeBase64Url(textPart.body.data);
  }

  const nestedPart = payload.parts?.flatMap((part) => part.parts ?? []).find((part) => part.mimeType === "text/plain" && part.body?.data);
  if (nestedPart?.body?.data) {
    return decodeBase64Url(nestedPart.body.data);
  }

  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }

  return "";
}

export class GmailHttpClient implements GmailSyncPort {
  constructor(
    private readonly accessToken: string,
    private readonly userId: string = "me",
    private readonly query: string = process.env.GMAIL_QUERY ?? "newer_than:30d"
  ) {}

  async listMessageIds(since?: string): Promise<string[]> {
    const searchQuery = since ? `${this.query} after:${since}` : this.query;
    const response = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/${this.userId}/messages?q=${encodeURIComponent(searchQuery)}`,
      {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to list Gmail messages: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as GmailListResponse;
    return (data.messages ?? []).map((message) => message.id).filter((id): id is string => Boolean(id));
  }

  async fetchMessage(messageId: string): Promise<GmailMessage | null> {
    const response = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/${this.userId}/messages/${messageId}?format=full`,
      {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      }
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error(`Failed to fetch Gmail message ${messageId}: ${response.status} ${response.statusText}`);
    }

    const payload = (await response.json()) as GmailApiPayload;
    const headers = payload.payload?.headers;

    return {
      id: payload.id ?? messageId,
      threadId: payload.threadId ?? messageId,
      subject: decodeHeader(headers, "subject") ?? "",
      from: decodeHeader(headers, "from"),
      receivedAt: payload.internalDate ? new Date(Number(payload.internalDate)).toISOString() : new Date().toISOString(),
      bodyText: extractBody(payload.payload),
    };
  }
}