import { api } from '../../services/api';
import { WalletResponse, WalletTransactionResponse, AddMoneyRequest, WithdrawRequest } from './types';

export const walletService = {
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

  addMoney: async (data: AddMoneyRequest): Promise<WalletTransactionResponse> => {
    const response = await api.post('/wallet/add-money', data);
    return response.data;
  },

  withdraw: async (data: WithdrawRequest): Promise<WalletTransactionResponse> => {
    const response = await api.post('/wallet/withdraw', data);
    return response.data;
  }
};
