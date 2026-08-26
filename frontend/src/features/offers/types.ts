export interface LoanOfferResponse {
  id: string;
  application_id: string;
  lender_match_id: string;
  lender_id: string;
  loan_amount: number;
  tenure: number;
  interest_rate: number;
  interest_rate_type: string;
  processing_fee: number;
  other_charges: number;
  emi?: number;
  status: string;
  valid_until?: string;
}
