export interface SendEmailParams {
  templateId?: string;
  toEmail?: string;
  toName?: string;
  subject?: string;
  variables?: Record<string, string | number | boolean | null>;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}
