export interface PaymentRequest {
  amount: number;
  transaction_reference: string;
  payment_method?: string; // defaults to "BANK_TRANSFER"
}

export interface RepaymentResponse {
  id: string;
  loan_account_id: string;
  amount: number;
  status: string;
  transaction_reference: string;
}
