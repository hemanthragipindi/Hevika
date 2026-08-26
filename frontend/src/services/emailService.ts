import emailjs from '@emailjs/browser';

export interface EmailTemplateParams {
  to_email: string;
  to_name?: string;
  subject: string;
  message: string;
  [key: string]: any; // Allow any custom template variables
}

class EmailService {
  private serviceId: string;
  private templateId: string;
  private publicKey: string;

  constructor() {
    this.serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID || '';
    this.templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '';
    this.publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '';
    
    if (this.publicKey) {
      emailjs.init({ publicKey: this.publicKey });
    }
  }

  /**
   * Send an email using EmailJS.
   * This is a utility function. It should not be used in a way that blocks
   * critical application logic (e.g., synchronous financial transactions).
   */
  async sendEmail(params: EmailTemplateParams): Promise<boolean> {
    if (!this.serviceId || !this.templateId || !this.publicKey) {
      console.warn('EmailJS is not configured. Email will not be sent.');
      console.warn('Payload:', params);
      return false;
    }

    try {
      const response = await emailjs.send(
        this.serviceId,
        this.templateId,
        params as unknown as Record<string, unknown>
      );
      
      console.log('Email sent successfully:', response.status, response.text);
      return true;
    } catch (error) {
      console.error('Failed to send email:', error);
      return false;
    }
  }
}

export const emailService = new EmailService();
