import type { EmailParserPort, GmailMessage, ParsedEmail } from "./pipeline";

function stripQuotedText(value: string): string {
  return value
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith(">"))
    .join("\n");
}

function stripSignatures(value: string): string {
  const signatureMarkers = ["-- ", "Sent from my", "Regards,", "Best regards,"];
  const lines = value.split(/\r?\n/);
  const signatureIndex = lines.findIndex((line) => signatureMarkers.some((marker) => line.includes(marker)));
  return signatureIndex >= 0 ? lines.slice(0, signatureIndex).join("\n") : value;
}

export class BasicEmailParser implements EmailParserPort {
  parse(message: GmailMessage): ParsedEmail {
    const cleanText = stripSignatures(stripQuotedText(`${message.subject}\n\n${message.bodyText}`)).trim();

    return {
      messageId: message.id,
      threadId: message.threadId,
      subject: message.subject.trim(),
      cleanText,
      receivedAt: message.receivedAt,
    };
  }
}