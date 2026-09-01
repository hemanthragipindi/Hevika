import { 
  JourneyStage, 
  UserProfile, 
  CreditAccount, 
  LoanApplication, 
  LoanOffer, 
  Disbursement,
  LoanAccount
} from '../types';

export interface JourneyData {
  profile: UserProfile | null;
  credit: CreditAccount | null;
  applications: LoanApplication[];
  offers: LoanOffer[];
  disbursements: Disbursement[];
  loans: LoanAccount[];
}

export const deriveJourneyStage = (data: JourneyData): JourneyStage => {
  const { profile, credit, applications, offers, disbursements, loans } = data;

  // 1. Active Loan takes precedence
  const activeLoan = loans.find(l => l.status === "ACTIVE" || l.status === "IN_ARREARS");
  if (activeLoan) {
    return "ACTIVE_LOAN";
  }

  // 2. Disbursement Processing
  const processingDisbursement = disbursements.find(d => 
    d.status === "INITIATED" || d.status === "PROCESSING"
  );
  if (processingDisbursement) {
    return "DISBURSEMENT_PROCESSING";
  }

  // 3. Offers Available
  const pendingOffer = offers.find(o => o.status === "PENDING");
  if (pendingOffer) {
    return "OFFER_AVAILABLE";
  }

  // 4. Loan Matching (Application is SUBMITTED or MATCHED)
  const matchingApp = applications.find(a => a.status === "SUBMITTED" || a.status === "MATCHED");
  if (matchingApp) {
    return "LOAN_MATCHING";
  }

  // 5. Loan Application (Draft)
  const draftApp = applications.find(a => a.status === "DRAFT");
  if (draftApp) {
    return "LOAN_APPLICATION";
  }

  // 6. Credit Available
  if (profile?.kyc_status === "APPROVED" && credit?.status === "ACTIVE") {
    return "CREDIT_AVAILABLE";
  }

  // 7. KYC Under Review
  if (profile?.kyc_status === "UNDER_REVIEW" || profile?.kyc_status === "SUBMITTED") {
    return "KYC_UNDER_REVIEW";
  }

  // 8. Needs KYC
  return "NEEDS_KYC";
};
