import { api } from '../../services/api';
import { LoanAccountResponse, RepaymentScheduleResponse } from './types';

export const loansService = {
  getMyLoans: async (): Promise<LoanAccountResponse[]> => {
    const response = await api.get('/loan-accounts');
    return response.data;
  },

  getRepaymentSchedule: async (accountId: string): Promise<RepaymentScheduleResponse[]> => {
    const response = await api.get(`/loan-accounts/${accountId}/schedule`);
    return response.data;
  }
};
