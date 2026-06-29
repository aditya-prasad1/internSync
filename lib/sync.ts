import type {
  ApplicationRecord,
  ApplicationRepository,
  EmailParserPort,
  GeminiExtractorPort,
  GmailSyncPort,
  SyncOrchestrator,
  SyncSummary,
} from "./pipeline";

function createApplicationId(record: ApplicationRecord): string {
  return `${record.userId}:${record.gmailMessageId ?? record.id}`;
}

export class ApplicationSyncService implements SyncOrchestrator {
  constructor(
    private readonly userId: string,
    private readonly gmail: GmailSyncPort,
    private readonly parser: EmailParserPort,
    private readonly extractor: GeminiExtractorPort,
    private readonly repository: ApplicationRepository
  ) {}

  async sync(): Promise<SyncSummary> {
    const summary: SyncSummary = {
      scanned: 0,
      parsed: 0,
      extracted: 0,
      stored: 0,
      skipped: 0,
      failed: 0,
    };

    const messageIds = await this.gmail.listMessageIds();
    summary.scanned = messageIds.length;

    for (const messageId of messageIds) {
      try {
        const message = await this.gmail.fetchMessage(messageId);
        if (!message) {
          summary.skipped += 1;
          continue;
        }

        summary.parsed += 1;
        const parsed = this.parser.parse(message);
        const extracted = await this.extractor.extract(parsed);
        summary.extracted += 1;

        const record: ApplicationRecord = {
          id: createApplicationId({
            id: message.id,
            userId: this.userId,
            gmailMessageId: message.id,
            companyName: extracted.companyName,
            title: extracted.title,
            applicationDate: extracted.applicationDate,
            status: extracted.status,
            portalLink: extracted.portalLink,
          }),
          userId: this.userId,
          gmailMessageId: message.id,
          gmailThreadId: message.threadId,
          rawSubject: message.subject,
          rawBody: message.bodyText,
          extractedAt: new Date().toISOString(),
          ...extracted,
        };

        await this.repository.upsert(record);
        summary.stored += 1;
      } catch (error) {
        summary.failed += 1;
        console.error("Application sync failed for message", messageId, error);
      }
    }

    return summary;
  }
}