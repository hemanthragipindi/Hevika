export type JourneyStage =
  | "NEEDS_KYC"
  | "KYC_IN_PROGRESS"
  | "KYC_UNDER_REVIEW"
  | "KYC_REJECTED"
  | "CREDIT_PENDING"
  | "CREDIT_AVAILABLE"
  | "WITHDRAWAL_PROCESSING"
  | "LOAN_APPLICATION"
  | "LOAN_MATCHING"
  | "OFFER_AVAILABLE"
  | "DISBURSEMENT_PROCESSING"
  | "ACTIVE_LOAN";

export type KycStatus = "NONE" | "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "REJECTED";

export interface CreditAccount {
  id: string;
  approved_limit: string;
  outstanding_exposure: string;
  available_credit: string;
  status: "ACTIVE" | "SUSPENDED" | "CLOSED";
}

export interface LoanApplication {
  id: string;
  requested_amount: string;
  status: "DRAFT" | "SUBMITTED" | "MATCHED" | "APPROVED" | "REJECTED" | "WITHDRAWN" | "DISBURSED";
}

export interface LoanOffer {
  id: string;
  loan_amount: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";
}

export interface Disbursement {
  id: string;
  status: "INITIATED" | "PROCESSING" | "PROCESSED" | "FAILED" | "REVERSED";
}

export interface LoanAccount {
  id: string;
  status: "PENDING_DISBURSEMENT" | "ACTIVE" | "IN_ARREARS" | "DEFAULTED" | "CLOSED";
}

export interface UserProfile {
  id: string;
  kyc_status: KycStatus;
}

export interface Withdrawal {
  id: string;
  amount: string;
  status: "PENDING" | "PROCESSING" | "PROCESSED" | "FAILED";
  term_id?: string;
  interest_rate?: string;
  tenure_months?: number;
  interest_amount?: string;
  total_repayment?: string;
  due_date?: string;
  created_at: string;
  processed_at?: string;
  reference_id?: string;
  provider_transaction_id?: string;
  payment_screenshot_key?: string;
}

export interface WithdrawalAmountOption {
  id: string;
  amount: string;
  status: "ACTIVE" | "INACTIVE";
}

export interface CreditTerm {
  id: string;
  tenure_months: number;
  interest_rate: string;
  status: "ACTIVE" | "INACTIVE";
}

export interface Repayment {
  id: string;
  total_due: string;
  principal_due: string;
  interest_due: string;
  remaining_amount: string;
  status: "PENDING" | "PROCESSING" | "PAID";
  due_date: string;
  created_at: string;
  payment_reference_id?: string;
  payment_screenshot_key?: string;
}

export interface PlatformPaymentSettings {
  bank_details?: string;
  upi_id?: string;
  upi_qr_document_id?: string;
}
