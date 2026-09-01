import { api } from './client';
import { PaymentRequest, RepaymentResponse } from '../types/payments';

export const paymentsApi = {
  createEmiOrder: async (data: { loan_account_id: string; amount: number }): Promise<{ id: string, provider_order_id: string, amount: number, currency: string }> => {
    const response = await api.post('/payments/create-emi-order', data);
    return response.data;
  },
  recordPayment: async (accountId: string, data: PaymentRequest): Promise<RepaymentResponse> => {
    const response = await api.post(`/loan-accounts/${accountId}/payments`, data);
    return response.data;
  },
};
