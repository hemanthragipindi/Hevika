export interface LenderMatchResponse {
  id: string;
  application_id: string;
  lender_id: string;
  lender_product_id: string;
  status: string;
  matched_at: string;
  sent_at?: string;
  response_at?: string;
  rejection_reason?: string;
}
