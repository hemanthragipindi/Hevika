import { api } from './api';
import { WithdrawalAmountOption, CreditTerm, Withdrawal } from '@hevika/shared';

export interface CreditAccount {
  id: string;
  user_id: string;
  approved_limit: number;
  outstanding_exposure: number;
  available_credit: number;
  status: string;
}

export interface WithdrawRequest {
  amount: number;
  bank_account_id: string;
  term_id: string;
  agreement_document_id: string;
  agreement_version: number;
  agreement_accepted: boolean;
}

export interface WithdrawalOptionsResponse {
  available_amounts: number[];
  allowed_terms: CreditTerm[];
}

export interface WithdrawPreviewRequest {
  amount: number;
  term_id: string;
}

export interface WithdrawPreviewResponse {
  amount: number;
  platform_commission: number;
  disbursement_amount: number;
  term_id: string;
  interest_rate: number;
  tenure_months: number;
  interest_amount: number;
  total_repayment: number;
  due_date: string;
}

export interface GenerateAgreementRequest {
  amount: number;
  term_id: string;
}

export interface GenerateAgreementResponse {
  document_id: string;
  version: number;
  generated_at: string;
  file_path: string;
  amount: number;
  platform_commission: number;
  disbursement_amount: number;
  term_id: string;
  interest_rate: number;
  tenure_months: number;
  interest_amount: number;
  total_repayment: number;
  due_date: string;
}

export const creditApi = {
  getAccount: async (): Promise<CreditAccount> => {
    const response = await api.get('/credit/account');
    return response.data;
  },

  withdraw: async (data: WithdrawRequest) => {
    const response = await api.post('/credit/withdraw', data);
    return response.data;
  },

  getTransactions: async () => {
    const response = await api.get('/credit/transactions');
    return response.data;
  },

  getWithdrawals: async () => {
    const response = await api.get('/credit/withdrawals');
    return response.data;
  },

  getWithdrawalOptions: async (): Promise<WithdrawalOptionsResponse> => {
    const response = await api.get('/credit/withdrawal-options');
    return response.data;
  },

  previewWithdrawal: async (data: WithdrawPreviewRequest): Promise<WithdrawPreviewResponse> => {
    const response = await api.post('/credit/withdraw/preview', data);
    return response.data;
  },

  generateAgreement: async (data: GenerateAgreementRequest): Promise<GenerateAgreementResponse> => {
    const response = await api.post('/credit/withdraw/generate-agreement', data);
    return response.data;
  },

  getAgreementUrl: (documentId: string): string => {
    const baseUrl = import.meta.env.VITE_API_URL || '/api/v1';
    // If the base URL doesn't include the origin (e.g. just '/api/v1'), prepend the current origin
    const isAbsolute = baseUrl.startsWith('http://') || baseUrl.startsWith('https://');
    const origin = isAbsolute ? '' : window.location.origin;
    
    return `${origin}${baseUrl}/credit/agreements/${documentId}`;
  },


  getRepayments: async () => {
    const response = await api.get('/credit/repayments');
    return response.data;
  },

  payManual: async (repaymentId: string, referenceId: string, screenshot: File) => {
    const formData = new FormData();
    formData.append('reference_id', referenceId);
    formData.append('screenshot', screenshot);

    const response = await api.post(`/credit/repayments/${repaymentId}/pay-manual`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getPlatformPaymentSettings: async () => {
    const response = await api.get('/credit/platform/payment-settings');
    return response.data;
  }
};
