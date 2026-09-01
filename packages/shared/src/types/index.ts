export type JourneyStage =
  | "NEEDS_KYC"
  | "KYC_UNDER_REVIEW"
  | "CREDIT_AVAILABLE"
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
