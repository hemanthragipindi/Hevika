export interface WalletResponse {
  id: string;
  user_id: string;
  currency: string;
  balance: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface WalletTransactionResponse {
  id: string;
  wallet_id: string;
  type: string;
  entry_type: string;
  amount: number;
  currency: string;
  status: string;
  reference?: string;
  idempotency_key: string;
  provider?: string;
  provider_transaction_id?: string;
  description?: string;
  metadata_json?: any;
  completed_at?: string;
  failure_reason?: string;
  created_at: string;
}

export interface AddMoneyRequest {
  amount: number;
  currency: string;
  payment_method: string;
  idempotency_key: string;
}

export interface WithdrawRequest {
  amount: number;
  currency: string;
  bank_account_id: string;
  idempotency_key: string;
}
