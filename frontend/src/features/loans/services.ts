import { api } from '../../services/api';
import { LoanAccountResponse, RepaymentScheduleResponse } from './types';

export const loansService = {
  getMyLoans: async (): Promise<LoanAccountResponse[]> => {
    const response = await api.get('/loan-accounts');
    return response.data;
  },

  getRepaymentSchedule: async (accountId: string): Promise<RepaymentScheduleResponse[]> => {
    const response = await api.get<RepaymentScheduleResponse[]>(`/loan-accounts/${accountId}/schedule`);
    return response.data;
  },

  createEmiOrder: async (loanAccountId: string, amount: number): Promise<{ id: string; provider_order_id: string; amount: number; currency: string }> => {
    const response = await api.post(`/payments/create-emi-order`, { loan_account_id: loanAccountId, amount });
    return response.data;
  }
};
