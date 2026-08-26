export interface PaymentAttemptResponse {
  id: string;
  provider: string;
  provider_order_id?: string;
  provider_payment_id?: string;
  provider_transaction_id?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentIntentResponse {
  id: string;
  user_id: string;
  wallet_id?: string;
  amount: number;
  currency: string;
  type: string;
  status: string;
  created_at: string;
  updated_at: string;
  attempts: PaymentAttemptResponse[];
  redirect_url?: string; // Appended dynamically for UI routing
}

export interface AddMoneyIntentRequest {
  amount: number;
  currency: string;
}

export interface WithdrawIntentRequest {
  amount: number;
  currency: string;
  bank_account_id: string;
}

export interface VerifyPaymentRequest {
  provider_payment_id: string;
}
