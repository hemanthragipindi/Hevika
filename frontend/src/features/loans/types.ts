export interface LoanAccountResponse {
  id: string;
  user_id: string;
  offer_id: string;
  account_number: string;
  status: string;
  principal_amount: number;
  total_interest_due: number;
  outstanding_principal: number;
  outstanding_interest: number;
  total_amount_due: number;
  next_due_date?: string;
}

export interface RepaymentScheduleResponse {
  id: string;
  loan_account_id: string;
  installment_number: number;
  due_date: string;
  principal_component: number;
  interest_component: number;
  total_due: number;
  amount_paid: number;
  status: string;
  paid_date?: string;
}
