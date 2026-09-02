import { 
  JourneyStage, 
  UserProfile, 
  CreditAccount, 
  LoanApplication, 
  LoanOffer, 
  Disbursement,
  LoanAccount,
  Withdrawal
} from '../types';

export interface JourneyData {
  profile: UserProfile | null;
  credit: CreditAccount | null;
  applications: LoanApplication[];
  offers: LoanOffer[];
  disbursements: Disbursement[];
  loans: LoanAccount[];
  withdrawals: Withdrawal[];
}

export const deriveJourneyStage = (data: JourneyData): JourneyStage => {
  const { profile, credit, withdrawals } = data;

  if (withdrawals?.some(w => w.status === "PENDING" || w.status === "PROCESSING")) {
    return "WITHDRAWAL_PROCESSING";
  }

  if (profile?.kyc_status === "APPROVED") {
    if (credit?.status === "ACTIVE") {
      return "CREDIT_AVAILABLE";
    }
    return "CREDIT_PENDING";
  }

  if (profile?.kyc_status === "REJECTED") {
    return "KYC_REJECTED";
  }

  if (profile?.kyc_status === "UNDER_REVIEW" || profile?.kyc_status === "SUBMITTED") {
    return "KYC_UNDER_REVIEW";
  }

  if (profile?.kyc_status === "DRAFT") {
    return "KYC_IN_PROGRESS";
  }

  return "NEEDS_KYC";
};
