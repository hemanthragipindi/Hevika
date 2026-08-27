import { useQuery } from '@tanstack/react-query';
import { walletApi } from '../api/wallet';

export function useWallet() {
  return useQuery({
    queryKey: ['wallet'],
    queryFn: walletApi.getWallet,
  });
}

export function useWalletTransactions() {
  return useQuery({
    queryKey: ['wallet', 'transactions'],
    queryFn: walletApi.getTransactions,
  });
}
