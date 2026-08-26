import emailjs from "@emailjs/browser";
import { env, isEmailConfigured } from "../../config/env";
import { SendEmailParams, EmailResult } from "./types";

class EmailService {
  private initialized = false;

  public initialize() {
    if (this.initialized) return;

    if (!isEmailConfigured()) {
      console.warn("[EmailJS] EmailJS is not configured. Email functionality is disabled.");
      return;
    }

    emailjs.init({
      publicKey: env.EMAILJS_PUBLIC_KEY,
    });
    this.initialized = true;
  }

  public isConfigured(): boolean {
    return isEmailConfigured();
  }

  public async sendEmail(params: SendEmailParams): Promise<EmailResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: "EmailJS is not configured",
      };
    }

    try {
      const templateId = params.templateId || env.EMAILJS_DEFAULT_TEMPLATE_ID;
      
      const templateParams = {
        to_email: params.toEmail,
        to_name: params.toName,
        subject: params.subject,
        ...params.variables,
      };

      const response = await emailjs.send(
        env.EMAILJS_SERVICE_ID,
        templateId,
        templateParams
      );

      console.log("[EmailJS] Email sent successfully");
      
      return {
        success: true,
        messageId: response.text, // EmailJS returns OK in text usually, or we can just omit messageId
      };
    } catch (error: any) {
      console.error("[EmailJS] Email sending failed", error?.text || error?.message || error);
      return {
        success: false,
        error: error?.text || error?.message || "Unknown error occurred during email sending",
      };
    }
  }

  // Development only test function
  public async sendTestEmail(): Promise<EmailResult> {
    // Determine if we are in development mode.
    // Vite exposes this via import.meta.env.DEV
    if (!import.meta.env.DEV) {
       return {
         success: false,
         error: "Test emails can only be sent in development mode",
       };
    }

    return this.sendEmail({
      toEmail: "test@example.com",
      toName: "Test User",
      subject: "Test Email from Hevika",
      variables: {
        message: "This is a test email sent during development.",
      }
    });
  }
}

export const emailService = new EmailService();
