import { useState, useEffect } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { api } from '../../../services/api';
import { loansService } from '../../loans/services';

export type JourneyState = 
  | 'LOADING'
  | 'KYC_REQUIRED'
  | 'KYC_UNDER_REVIEW'
  | 'KYC_REJECTED'
  | 'CREDIT_APPROVED'
  | 'LOAN_APPLICATION_PENDING'
  | 'LOAN_ACTIVE'
  | 'ERROR';

export function useJourneyState() {
  const { user } = useAuthStore();
  const [journeyState, setJourneyState] = useState<JourneyState>('LOADING');
  const [creditLimit, setCreditLimit] = useState<number | null>(null);
  const [availableCredit, setAvailableCredit] = useState<number | null>(null);
  const [activeLoanId, setActiveLoanId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function fetchState() {
      try {
        if (!user) {
          setJourneyState('LOADING');
          return;
        }

        if (user.kyc_status === 'NOT_STARTED' || user.kyc_status === 'REJECTED') {
          if (mounted) setJourneyState(user.kyc_status === 'REJECTED' ? 'KYC_REJECTED' : 'KYC_REQUIRED');
          return;
        }

        if (user.kyc_status === 'UNDER_REVIEW') {
          if (mounted) setJourneyState('KYC_UNDER_REVIEW');
          return;
        }

        if (user.kyc_status === 'APPROVED') {
          // Check for active credit account
          try {
            const creditRes = await api.get('/credit/account');
            const account = creditRes.data;
            if (mounted) {
              setCreditLimit(account.approved_limit);
              setAvailableCredit(account.available_credit);
            }
          } catch (e) {
            console.warn("Could not fetch credit account, might not exist yet.");
          }

          // Check for active loans or pending applications
          const loans = await loansService.getMyLoans();
          const activeLoan = loans.find(l => l.status === 'ACTIVE');
          
          if (activeLoan && mounted) {
            setActiveLoanId(activeLoan.id);
            setJourneyState('LOAN_ACTIVE');
            return;
          }

          // Check for pending applications
          const appsRes = await api.get('/loan-applications');
          const activeApp = appsRes.data.find((a: any) => ['DRAFT', 'SUBMITTED'].includes(a.status));
          
          if (activeApp && mounted) {
            setJourneyState('LOAN_APPLICATION_PENDING');
            return;
          }

          if (mounted) {
            setJourneyState('CREDIT_APPROVED');
          }
        }
      } catch (error) {
        console.error("Error fetching journey state:", error);
        if (mounted) setJourneyState('ERROR');
      }
    }

    fetchState();

    return () => {
      mounted = false;
    };
  }, [user]);

  return { journeyState, creditLimit, availableCredit, activeLoanId };
}
