import { useMutation, useQueryClient } from '@tanstack/react-query';
import { paymentsApi } from '../api/payments';
import { PaymentRequest } from '../types/payments';
import { LOAN_ACCOUNTS_KEY, REPAYMENT_SCHEDULE_KEY } from './useServicing';

export function useCreateEmiOrder() {
  return useMutation({
    mutationFn: (data: { loan_account_id: string; amount: number }) =>
      paymentsApi.createEmiOrder(data),
  });
}

export function useRecordPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ accountId, data }: { accountId: string; data: PaymentRequest }) =>
      paymentsApi.recordPayment(accountId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: LOAN_ACCOUNTS_KEY });
      queryClient.invalidateQueries({
        queryKey: [REPAYMENT_SCHEDULE_KEY, variables.accountId],
      });
    },
  });
}
