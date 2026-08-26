export interface LoanProductAvailable {
  id: string;
  code: string;
  category: string;
  name: string;
  min_amount: number;
  max_amount: number;
  min_tenure: number;
  max_tenure: number;
  status: string;
}

export interface LoanApplicationCreate {
  loan_product_id: string;
  requested_amount: number;
  requested_tenure: number;
  purpose?: string;
}

export interface LoanApplicationResponse {
  id: string;
  application_number: string;
  user_id: string;
  loan_product_id: string;
  requested_amount: number;
  requested_tenure: number;
  purpose?: string;
  status: string;
  submitted_at?: string;
}

export interface FailedRule {
  rule: string;
  reason: string;
}

export interface EligibilityResponse {
  eligible: boolean;
  failed_rules: FailedRule[];
}

export interface DocumentResponse {
  id: string;
  document_type: string;
  status: string;
  created_at: string;
}
