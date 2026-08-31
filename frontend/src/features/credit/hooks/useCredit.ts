import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../services/api';

export interface RuleResult {
  rule: string;
  passed: boolean;
  reason: string;
}

export interface CreditAssessment {
  id: string;
  assessment_date: string;
  ruleset_version: string;
  calculation_version: string;
  calculated_max_limit: number;
  status: 'ELIGIBLE' | 'INELIGIBLE';
  rule_results: RuleResult[];
}

export const useCreditAssessment = () => {
  return useQuery({
    queryKey: ['credit-assessment'],
    queryFn: async () => {
      try {
        const response = await api.get<CreditAssessment>('/credit/assessment');
        return response.data;
      } catch (error: any) {
        if (error.response?.status === 404) return null;
        throw error;
      }
    }
  });
};

export const useEvaluateCredit = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const response = await api.post<CreditAssessment>('/credit/evaluate');
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['credit-assessment'] });
    }
  });
};

// DEV ONLY hooks
export const useSetMockBureau = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      bureau_score: number;
      monthly_income: number;
      existing_monthly_emi: number;
      total_outstanding_debt: number;
    }) => {
      const response = await api.post('/dev/credit/mock-bureau-pull', data);
      return response.data;
    },
    onSuccess: () => {
      // Allow them to re-evaluate easily
      queryClient.invalidateQueries({ queryKey: ['credit-assessment'] });
    }
  });
};
