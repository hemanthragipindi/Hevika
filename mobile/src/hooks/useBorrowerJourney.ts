import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { api } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { 
  UserProfile, 
  CreditAccount, 
  LoanApplication, 
  LoanOffer, 
  Disbursement,
  LoanAccount,
  JourneyData,
  deriveJourneyStage 
} from '@hevika/shared';

export const useBorrowerJourney = () => {
  const { isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  
  const enabled = isAuthenticated;

  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const { data } = await api.get<UserProfile>(`/users/me/profile`);
      return data;
    },
    enabled,
  });

  const creditQuery = useQuery({
    queryKey: ['credit'],
    queryFn: async () => {
      try {
        const { data } = await api.get<CreditAccount>(`/credit/account`);
        return data;
      } catch (err: any) {
        if (err.response?.status === 404) return null;
        throw err;
      }
    },
    enabled,
  });

  const applicationsQuery = useQuery({
    queryKey: ['applications'],
    queryFn: async () => {
      const { data } = await api.get<LoanApplication[]>(`/loan-applications`);
      return data;
    },
    enabled,
  });

  const activeApp = applicationsQuery.data?.find(a => 
    a.status === "SUBMITTED" || a.status === "MATCHED" || a.status === "APPROVED"
  );
  
  const offersQuery = useQuery({
    queryKey: ['offers', activeApp?.id],
    queryFn: async () => {
      if (!activeApp) return [];
      const { data } = await api.get<LoanOffer[]>(`/loan-offers/application/${activeApp.id}`);
      return data;
    },
    enabled: !!activeApp && enabled,
  });

  const loansQuery = useQuery({
    queryKey: ['loans'],
    queryFn: async () => {
      const { data } = await api.get<LoanAccount[]>(`/loan-servicing/`);
      return data;
    },
    enabled,
  });

  const activeOffer = offersQuery.data?.find(o => o.status === "ACCEPTED");
  
  const disbursementQuery = useQuery({
    queryKey: ['disbursement', activeOffer?.id],
    queryFn: async () => {
      if (!activeOffer) return null;
      try {
        const { data } = await api.get<Disbursement>(`/disbursements/offer/${activeOffer.id}`);
        return data;
      } catch (err: any) {
        if (err.response?.status === 404) return null;
        throw err;
      }
    },
    enabled: !!activeOffer && enabled,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'INITIATED' || status === 'PROCESSING') {
        return 3000;
      }
      return false;
    }
  });

  useEffect(() => {
    if (disbursementQuery.data?.status === 'PROCESSED') {
      // Invalidate queries to fetch latest credit and loans
      queryClient.invalidateQueries({ queryKey: ['credit'] });
      queryClient.invalidateQueries({ queryKey: ['loans'] });
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    }
  }, [disbursementQuery.data?.status, queryClient]);

  const isLoading = profileQuery.isLoading || creditQuery.isLoading || applicationsQuery.isLoading || loansQuery.isLoading;

  const journeyData: JourneyData = {
    profile: profileQuery.data ?? null,
    credit: creditQuery.data ?? null,
    applications: applicationsQuery.data ?? [],
    offers: offersQuery.data ?? [],
    disbursements: disbursementQuery.data ? [disbursementQuery.data] : [],
    loans: loansQuery.data ?? [],
  };

  const stage = deriveJourneyStage(journeyData);

  return {
    stage,
    journeyData,
    isLoading,
    queries: {
      profile: profileQuery,
      credit: creditQuery,
      applications: applicationsQuery,
      offers: offersQuery,
      loans: loansQuery,
      disbursement: disbursementQuery
    }
  };
};
