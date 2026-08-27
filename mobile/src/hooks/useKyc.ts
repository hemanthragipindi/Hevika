import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { kycApi, KycVerificationRequest } from '../api/kyc';

export const MY_KYC_QUERY_KEY = ['myKyc'];

export function useMyKyc() {
  return useQuery({
    queryKey: MY_KYC_QUERY_KEY,
    queryFn: () => kycApi.getMyKyc(),
  });
}

export function useSubmitKyc() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: KycVerificationRequest) => kycApi.submitKyc(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: MY_KYC_QUERY_KEY });
    },
  });
}
