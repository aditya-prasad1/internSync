export type ApplicationStatus = "Applied" | "OA" | "Interview" | "Offer" | "Rejected";

export interface ApplicationJson {
  companyName: string;
  title: string;
  applicationDate: string;
  status: ApplicationStatus;
  portalLink: string | null;
}

export interface ApplicationRecord extends ApplicationJson {
  id: string;
  userId: string;
  gmailMessageId?: string;
  gmailThreadId?: string;
  rawSubject?: string;
  rawBody?: string;
  extractedAt?: string;
}

export interface GmailMessage {
  id: string;
  threadId: string;
  subject: string;
  from?: string;
  receivedAt: string;
  bodyText: string;
}

export interface ParsedEmail {
  messageId: string;
  threadId: string;
  subject: string;
  cleanText: string;
  receivedAt: string;
}

export interface GmailSyncPort {
  listMessageIds(since?: string): Promise<string[]>;
  fetchMessage(messageId: string): Promise<GmailMessage | null>;
}

export interface EmailParserPort {
  parse(message: GmailMessage): ParsedEmail;
}

export interface GeminiExtractorPort {
  extract(input: ParsedEmail): Promise<ApplicationJson>;
}

export interface ApplicationRepository {
  upsert(application: ApplicationRecord): Promise<ApplicationRecord>;
  list(userId: string): Promise<ApplicationRecord[]>;
}

export interface SyncSummary {
  scanned: number;
  parsed: number;
  extracted: number;
  stored: number;
  skipped: number;
  failed: number;
}

export interface SyncOrchestrator {
  sync(): Promise<SyncSummary>;
}