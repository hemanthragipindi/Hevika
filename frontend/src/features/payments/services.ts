import { api } from '../../services/api';
import {
  PaymentIntentResponse,
  AddMoneyIntentRequest,
  WithdrawIntentRequest,
  VerifyPaymentRequest
} from './types';

export const paymentService = {
  getIntent: async (id: string): Promise<PaymentIntentResponse> => {
    const response = await api.get(`/payments/${id}`);
    return response.data;
  },

  addMoney: async (data: AddMoneyIntentRequest): Promise<PaymentIntentResponse> => {
    const response = await api.post('/payments/add-money', data);
    return response.data;
  },

  withdraw: async (data: WithdrawIntentRequest): Promise<PaymentIntentResponse> => {
    const response = await api.post('/payments/withdraw', data);
    return response.data;
  },

  verifyAddMoney: async (id: string, data: VerifyPaymentRequest): Promise<PaymentIntentResponse> => {
    const response = await api.post(`/payments/${id}/verify`, data);
    return response.data;
  }
};
