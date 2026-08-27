import { Decimal } from 'decimal.js';

// --- Disbursement ---

export interface DisbursementResponse {
  id: string;
  offer_id: string;
  amount: number;
  status: string; // "COMPLETED" only in current backend
  expected_date?: string;
  actual_date?: string;
  transaction_reference?: string;
}

// --- Loan Account ---

export interface LoanAccountResponse {
  id: string;
  user_id: string;
  offer_id: string;
  account_number: string;
  status: 'ACTIVE' | 'CLOSED';
  principal_amount: number;
  total_interest_due: number;
  outstanding_principal: number;
  outstanding_interest: number;
  total_amount_due: number;
  next_due_date?: string; // ISO date string
}

// --- Repayment Schedule (one row per EMI installment) ---

export interface RepaymentScheduleResponse {
  id: string;
  loan_account_id: string;
  installment_number: number;
  due_date: string;
  principal_component: number;
  interest_component: number;
  total_due: number;
  amount_paid: number;
  status: 'PENDING' | 'PARTIAL' | 'PAID';
  paid_date?: string;
}
