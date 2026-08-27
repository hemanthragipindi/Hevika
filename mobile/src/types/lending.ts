import { Decimal } from 'decimal.js';

// LenderMatch — created synchronously during POST /submit
export interface LenderMatchResponse {
  id: string;
  application_id: string;
  lender_id: string;
  lender_product_id: string;
  status: 'MATCHED' | 'ACCEPTED' | 'REJECTED';
  matched_at: string;
  sent_at?: string;
  response_at?: string;
  rejection_reason?: string;
}

// LoanOffer — created when a lender ACCEPTs a match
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
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED';
  valid_until?: string;
}

// Public lender info — from GET /lenders/public (no auth required)
export interface PublicLenderResponse {
  id: string;
  name: string;
}
