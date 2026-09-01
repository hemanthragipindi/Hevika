import { useState, useEffect } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { api } from '../../../services/api';

export function useCreditAccount() {
  const { user } = useAuthStore();
  const [creditLimit, setCreditLimit] = useState<number | null>(null);
  const [availableCredit, setAvailableCredit] = useState<number | null>(null);
  const [outstandingCredit, setOutstandingCredit] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function fetchCredit() {
      if (!user || user.user_type !== 'BORROWER' || user.kyc_status !== 'APPROVED') {
        if (mounted) setIsLoading(false);
        return;
      }

      try {
        const res = await api.get('/credit/account');
        if (mounted) {
          setCreditLimit(res.data.approved_limit);
          setAvailableCredit(res.data.available_credit);
          setOutstandingCredit(res.data.outstanding_exposure);
        }
      } catch (err) {
        console.warn("Could not fetch credit account.");
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    fetchCredit();

    // Setup an interval to periodically fetch credit if needed, or rely on mutate/revalidation.
    // For now, it's just fetched on mount/user change.

    return () => {
      mounted = false;
    };
  }, [user]);

  return { creditLimit, availableCredit, outstandingCredit, isLoading };
}
