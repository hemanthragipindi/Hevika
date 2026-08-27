export interface UserEmploymentCreate {
  employment_type: string;
  employer_name?: string;
  monthly_income?: number;
  start_date?: string;
  is_current?: boolean;
}

export interface UserEmploymentResponse {
  id: string;
  user_id: string;
  employment_type: string;
  employer_name?: string;
  monthly_income?: number;
  start_date?: string;
  is_current: boolean;
  created_at: string;
  updated_at: string;
}
