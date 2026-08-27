import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { lendingApi } from '../api/lending';

export const LENDER_MATCHES_KEY = 'lenderMatches';
export const LOAN_OFFERS_KEY = 'loanOffers';
export const LOAN_OFFER_KEY = 'loanOffer';
export const PUBLIC_LENDERS_KEY = ['publicLenders'];

/**
 * State machine (authoritative from backend audit):
 *
 * LoanApplication status is always the entity field:
 *   DRAFT → SUBMITTED → WITHDRAWN
 *   (no ELIGIBLE/MATCHED/OFFER_AVAILABLE on the application itself)
 *
 * LenderMatch (separate entity, per lender):
 *   MATCHED → ACCEPTED | REJECTED
 *
 * LoanOffer (created when lender ACCEPTs a match):
 *   PENDING → ACCEPTED | EXPIRED
 *
 * Polling is only justified for SUBMITTED applications because:
 *   - Eligibility is synchronous (no poll needed)
 *   - Matching is synchronous (no poll needed)
 *   - Lender responding to a match is ASYNC from the borrower's perspective
 *   - We poll for new offers only while the user is actively on the matches screen
 */

export function usePublicLenders() {
  return useQuery({
    queryKey: PUBLIC_LENDERS_KEY,
    queryFn: () => lendingApi.getPublicLenders(),
    staleTime: 10 * 60 * 1000, // 10 minutes — lender list is relatively static
  });
}

export function useMatches(applicationId: string) {
  return useQuery({
    queryKey: [LENDER_MATCHES_KEY, applicationId],
    queryFn: () => lendingApi.getMatches(applicationId),
    enabled: !!applicationId,
  });
}

/**
 * useOffers with backend-data-driven polling.
 * Polling is active (7s) when:
 *   1. The matches screen is mounted (enabled=true, controlled by caller)
 *   2. AND no PENDING offer exists yet from the backend
 *
 * Polling stops automatically once the backend returns any PENDING offer.
 * The stopping condition is authoritative backend data, not a local boolean.
 *
 * @param applicationId — the application to fetch offers for
 * @param screenActive — true only while the Matches screen is mounted/focused.
 *   Prevents background polling when the user navigates away.
 */
export function useOffers(applicationId: string, screenActive: boolean) {
  return useQuery({
    queryKey: [LOAN_OFFERS_KEY, applicationId],
    queryFn: () => lendingApi.getOffers(applicationId),
    enabled: !!applicationId && screenActive,
    refetchInterval: (query) => {
      if (!screenActive) return false;
      const offers = query.state.data;
      // Stop polling as soon as the backend has returned at least one PENDING offer.
      // An ACCEPTED or EXPIRED offer also means the wait is over.
      if (offers && offers.length > 0) return false;
      // No offers yet — continue polling while screen is active.
      return 7000;
    },
  });
}

export function useAcceptOffer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (offerId: string) => lendingApi.acceptOffer(offerId),
    onSuccess: (data) => {
      // Immediately update the specific offer in cache so UI reflects ACCEPTED
      queryClient.setQueryData([LOAN_OFFER_KEY, data.id], data);
      // Invalidate the offers list for this application to refresh all offer statuses
      queryClient.invalidateQueries({ queryKey: [LOAN_OFFERS_KEY, data.application_id] });
    },
  });
}
