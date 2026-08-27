import { api } from './client';
import { WalletResponse, WalletTransactionResponse } from '../types/wallet';

export const walletApi = {
  getWallet: async (): Promise<WalletResponse> => {
    const response = await api.get('/wallet');
    return response.data;
  },

  getTransactions: async (): Promise<WalletTransactionResponse[]> => {
    const response = await api.get('/wallet/transactions');
    return response.data;
  },

  getTransaction: async (id: string): Promise<WalletTransactionResponse> => {
    const response = await api.get(`/wallet/transactions/${id}`);
    return response.data;
  },
};
