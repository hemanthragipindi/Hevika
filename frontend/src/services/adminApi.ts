import { api } from './api';

export interface KycApplicationSummaryResponse {
  user_id: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  kyc_status: string;
  submitted_at: string;
}

export interface AdminUserSummaryResponse {
  user_id: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  kyc_status: string;
  has_credit: boolean;
  created_at: string;
}

export interface AdminWithdrawalResponse {
  id: string;
  user_id: string;
  user_name: string;
  email?: string;
  amount: number;
  status: string;
  created_at: string;
  reference_id?: string;
  bank_account_name?: string;
  bank_account_number?: string;
  bank_ifsc?: string;
  bank_name?: string;
  payment_screenshot_key?: string;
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
  email?: string;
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
  email?: string;
  approved_limit: number;
  outstanding_exposure: number;
  available_credit: number;
  status: string;
  approved_at: string;
}

export const adminApi = {
  getAllUsers: async (): Promise<AdminUserSummaryResponse[]> => {
    const response = await api.get<AdminUserSummaryResponse[]>('/admin/kyc/users');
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
    const response = await api.get<CreditAccountSummaryResponse[]>('/admin/kyc/credit/accounts');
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
    const response = await api.get('/admin/kyc/transactions');
    return response.data;
  },

  listWithdrawals: async (): Promise<AdminWithdrawalResponse[]> => {
    const response = await api.get<AdminWithdrawalResponse[]>('/admin/kyc/withdrawals');
    return response.data;
  },

  approveWithdrawal: async (withdrawalId: string, formData: FormData): Promise<any> => {
    // formData should contain 'reference_id' and 'screenshot' file
    const response = await api.post(`/admin/kyc/withdrawals/${withdrawalId}/approve`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  rejectWithdrawal: async (withdrawalId: string, reason: string): Promise<any> => {
    const formData = new FormData();
    formData.append('reason', reason);
    const response = await api.post(`/admin/kyc/withdrawals/${withdrawalId}/reject`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  getAuditLogs: async (limit: number = 50, offset: number = 0): Promise<AdminAuditLogResponse[]> => {
    const response = await api.get<AdminAuditLogResponse[]>(`/admin/kyc/audit?limit=${limit}&offset=${offset}`);
    return response.data;
  },

  getPaymentSettings: async (): Promise<PlatformPaymentSettingsResponse> => {
    const response = await api.get('/admin/kyc/settings/payment');
    return response.data;
  },

  updatePaymentSettings: async (bank_details: string, upi_id: string, qr_document?: File): Promise<PlatformPaymentSettingsResponse> => {
    const formData = new FormData();
    if (bank_details) formData.append('bank_details', bank_details);
    if (upi_id) formData.append('upi_id', upi_id);
    if (qr_document) formData.append('qr_document', qr_document);

    const response = await api.put('/admin/kyc/settings/payment', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getRepayments: async (): Promise<AdminRepaymentResponse[]> => {
    const response = await api.get('/admin/kyc/repayments');
    return response.data;
  },

  approveRepayment: async (repaymentId: string): Promise<AdminRepaymentResponse> => {
    const response = await api.post(`/admin/kyc/repayments/${repaymentId}/approve`);
    return response.data;
  },

  rejectRepayment: async (repaymentId: string, reason: string): Promise<AdminRepaymentResponse> => {
    const response = await api.post(`/admin/kyc/repayments/${repaymentId}/reject`, { reason });
    return response.data;
  },

  getRepaymentScreenshot: async (repaymentId: string): Promise<{ url: string; mime_type: string }> => {
    const response = await api.get(`/admin/kyc/repayments/${repaymentId}/screenshot`);
    return response.data;
  }
};

export interface AdminAuditLogResponse {
  id: string;
  admin_user_id: string;
  action: string;
  resource_type: string;
  resource_id: string;
  request_id?: string;
  reason?: string;
  metadata_?: Record<string, any>;
  timestamp: string;
}

export interface PlatformPaymentSettingsResponse {
  bank_details?: string;
  upi_id?: string;
  upi_qr_document_id?: string;
}

export interface AdminRepaymentResponse {
  id: string;
  user_id: string;
  user_name: string;
  email?: string;
  total_due: number;
  status: string;
  created_at: string;
  payment_reference_id?: string;
  payment_screenshot_key?: string;
}
