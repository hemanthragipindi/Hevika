import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { loansApi } from '../api/loans';
import { LoanApplicationCreate } from '../types/loans';

export const LOAN_PRODUCTS_QUERY_KEY = ['loanProducts'];
export const MY_APPLICATIONS_QUERY_KEY = ['myApplications'];
export const APPLICATION_QUERY_KEY = 'application';

/**
 * Backend state machine (from service.py audit):
 * 
 * submit_application() runs eligibility synchronously:
 *   - ELIGIBLE  → status = SUBMITTED, then match_application() fires immediately
 *   - INELIGIBLE → status stays DRAFT, history entry added with "Eligibility failed" reason
 *
 * LenderMatch statuses (from lender_matching/service.py):
 *   MATCHED → (after lender accepts/rejects offer)
 *
 * Terminal states where polling must stop:
 *   SUBMITTED (matches created, waiting for lender offer actions)
 *   WITHDRAWN
 */
const POLLING_ACTIVE_STATUSES = new Set(['SUBMITTED']);
const TERMINAL_STATUSES = new Set(['DRAFT', 'WITHDRAWN', 'REJECTED']);

export function useLoanProducts() {
  return useQuery({
    queryKey: LOAN_PRODUCTS_QUERY_KEY,
    queryFn: () => loansApi.getAvailableProducts(),
    staleTime: 5 * 60 * 1000, // 5 minutes - products don't change often
  });
}

export function useMyApplications() {
  return useQuery({
    queryKey: MY_APPLICATIONS_QUERY_KEY,
    queryFn: () => loansApi.getMyApplications(),
  });
}

export function useApplication(id: string) {
  return useQuery({
    queryKey: [APPLICATION_QUERY_KEY, id],
    queryFn: () => loansApi.getApplication(id),
    enabled: !!id,
    // NOTE: Eligibility runs synchronously in the backend during submit_application().
    // So polling is not needed during eligibility — the POST /submit response already
    // contains the final status (SUBMITTED or still DRAFT on failure).
    // We poll only if the application is SUBMITTED to detect offer activity
    // from lenders (future Milestone 3.6 state changes).
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status && POLLING_ACTIVE_STATUSES.has(status)) {
        return 5000; // 5s polling for offer activity
      }
      return false; // No polling for DRAFT or terminal states
    },
  });
}

export function useCreateApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: LoanApplicationCreate) => loansApi.createApplication(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: MY_APPLICATIONS_QUERY_KEY });
    },
  });
}

export function useSubmitApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => loansApi.submitApplication(id),
    onSuccess: (data) => {
      // Update both the list and the specific application cache immediately.
      // If eligibility failed, status will still be DRAFT — the UI must
      // read status from response and show the failure reason, not assume success.
      queryClient.invalidateQueries({ queryKey: MY_APPLICATIONS_QUERY_KEY });
      queryClient.setQueryData([APPLICATION_QUERY_KEY, data.id], data);
    },
  });
}
