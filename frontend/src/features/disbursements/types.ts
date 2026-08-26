export interface DisbursementResponse {
  id: string;
  offer_id: string;
  amount: number;
  status: string;
  expected_date?: string;
  actual_date?: string;
  transaction_reference?: string;
}
