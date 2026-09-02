import { api } from './api';

export interface KycApplicationSummaryResponse {
  user_id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  kyc_status: string;
  submitted_at: string;
}

export interface AdminUserSummaryResponse {
  user_id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  kyc_status: string;
  has_credit: boolean;
  created_at: string;
}

export interface KycDocumentDetail {
  id: string;
  kyc_type: string;
  status: string;
  document_id?: string;
  extracted_data?: Record<string, any>;
  match_result?: Record<string, any>;
  verified_at?: string;
  created_at: string;
}

export interface KycApplicationDetailResponse {
  user_id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  dob?: string;
  gender?: string;
  kyc_status: string;
  documents: KycDocumentDetail[];
}

export interface CreditAccountSummaryResponse {
  id: string;
  user_id: string;
  first_name?: string;
  last_name?: string;
  email: string;
  approved_limit: number;
  outstanding_exposure: number;
  available_credit: number;
  status: string;
  approved_at: string;
}

export const adminApi = {
  getAllUsers: async (): Promise<AdminUserSummaryResponse[]> => {
    const response = await api.get<AdminUserSummaryResponse[]>('/admin/users');
    return response.data;
  },

  getPendingApplications: async (): Promise<KycApplicationSummaryResponse[]> => {
    const response = await api.get<KycApplicationSummaryResponse[]>('/admin/kyc/applications');
    return response.data;
  },

  getApplicationDetails: async (userId: string): Promise<KycApplicationDetailResponse> => {
    const response = await api.get<KycApplicationDetailResponse>(`/admin/kyc/applications/${userId}`);
    return response.data;
  },

  viewDocument: async (documentId: string): Promise<{ url: string }> => {
    const response = await api.get<{ url: string }>(`/admin/kyc/documents/${documentId}/view`);
    return response.data;
  },

  decideDocument: async (userId: string, documentId: string, decision: 'VERIFIED' | 'REJECTED', reason?: string): Promise<{ success: boolean; status: string }> => {
    const response = await api.post(`/admin/kyc/applications/${userId}/documents/${documentId}/decide`, { decision, reason });
    return response.data;
  },

  decideApplication: async (userId: string, decision: 'APPROVED' | 'REJECTED', reason?: string, credit_limit?: number, term_ids?: string[]): Promise<{ success: boolean; status: string }> => {
    const response = await api.post(`/admin/kyc/applications/${userId}/decide`, { decision, reason, credit_limit, term_ids });
    return response.data;
  },

  getCreditAccounts: async (): Promise<CreditAccountSummaryResponse[]> => {
    const response = await api.get<CreditAccountSummaryResponse[]>('/admin/credit/accounts');
    return response.data;
  },

  changeCreditLimit: async (accountId: string, newLimit: number, reason: string): Promise<any> => {
    const response = await api.post(`/admin/kyc/credit/accounts/${accountId}/limit`, { new_limit: newLimit, reason });
    return response.data;
  },

  getUserRepayments: async (userId: string): Promise<any[]> => {
    const response = await api.get(`/admin/kyc/users/${userId}/repayments`);
    return response.data;
  },

  listTransactions: async () => {
    const response = await api.get('/admin/transactions');
    return response.data;
  }
};
