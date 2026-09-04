import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import axios from 'axios';
import { useAuthStore } from '../../store/authStore';
import { 
  UserProfile, 
  CreditAccount, 
  LoanApplication, 
  LoanOffer, 
  Disbursement,
  LoanAccount,
  Withdrawal,
  JourneyData,
  deriveJourneyStage 
} from '@hevika/shared';

import { queryClient } from '../../main';

const API_BASE = '/api/v1';

export const useBorrowerJourney = () => {
  const { accessToken } = useAuthStore();
  
  const headers = {
    Authorization: `Bearer ${accessToken}`,
  };

  const enabled = !!accessToken;

  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryClient,
    queryFn: async () => {
      const { data } = await axios.get<UserProfile>(`${API_BASE}/users/me/profile`, { headers });
      return data;
    },
    enabled,
  });

  const creditQuery = useQuery({
    queryKey: ['credit'],
    queryClient,
    queryFn: async () => {
      try {
        const { data } = await axios.get<CreditAccount>(`${API_BASE}/credit/account`, { headers });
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
    queryClient,
    queryFn: async () => {
      const { data } = await axios.get<LoanApplication[]>(`${API_BASE}/loan-applications`, { headers });
      return data;
    },
    enabled,
  });

  const activeApp = applicationsQuery.data?.find(a => 
    a.status === "SUBMITTED" || a.status === "MATCHED" || a.status === "APPROVED"
  );
  
  const offersQuery = useQuery({
    queryKey: ['offers', activeApp?.id],
    queryClient,
    queryFn: async () => {
      if (!activeApp) return [];
      const { data } = await axios.get<LoanOffer[]>(`${API_BASE}/loan-offers/application/${activeApp.id}`, { headers });
      return data;
    },
    enabled: !!activeApp && enabled,
  });

  const loansQuery = useQuery({
    queryKey: ['loans'],
    queryClient,
    queryFn: async () => {
      const { data } = await axios.get<LoanAccount[]>(`${API_BASE}/loan-accounts/`, { headers });
      return data;
    },
    enabled,
  });

  const activeOffer = offersQuery.data?.find(o => o.status === "ACCEPTED");
  
  const disbursementQuery = useQuery({
    queryKey: ['disbursement', activeOffer?.id],
    queryClient,
    queryFn: async () => {
      if (!activeOffer) return null;
      try {
        const { data } = await axios.get<Disbursement>(`${API_BASE}/disbursements/offer/${activeOffer.id}`, { headers });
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

  const withdrawalsQuery = useQuery({
    queryKey: ['withdrawals'],
    queryClient,
    queryFn: async () => {
      try {
        const { data } = await axios.get<Withdrawal[]>(`${API_BASE}/credit/withdrawals`, { headers });
        return data;
      } catch (err: any) {
        if (err.response?.status === 404) return [];
        throw err;
      }
    },
    enabled,
    refetchInterval: (query) => {
      const hasPending = query.state.data?.some(w => w.status === 'PENDING' || w.status === 'PROCESSING');
      return hasPending ? 3000 : false;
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

  const isLoading = profileQuery.isLoading || creditQuery.isLoading || applicationsQuery.isLoading || loansQuery.isLoading || withdrawalsQuery.isLoading;

  const journeyData: JourneyData = {
    profile: profileQuery.data ?? null,
    credit: creditQuery.data ?? null,
    applications: applicationsQuery.data ?? [],
    offers: offersQuery.data ?? [],
    disbursements: disbursementQuery.data ? [disbursementQuery.data] : [],
    loans: loansQuery.data ?? [],
    withdrawals: withdrawalsQuery.data ?? [],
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
      disbursement: disbursementQuery,
      withdrawals: withdrawalsQuery
    }
  };
};
