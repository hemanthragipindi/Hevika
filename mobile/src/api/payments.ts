import { api } from './client';
import { PaymentRequest, RepaymentResponse } from '../types/payments';

export const paymentsApi = {
  recordPayment: async (accountId: string, data: PaymentRequest): Promise<RepaymentResponse> => {
    const response = await api.post(`/loan-accounts/${accountId}/payments`, data);
    return response.data;
  },
};
