import { useQuery } from '@tanstack/react-query';
import { servicingApi } from '../api/servicing';

export const DISBURSEMENT_KEY = 'disbursement';
export const LOAN_ACCOUNTS_KEY = ['loanAccounts'];
export const REPAYMENT_SCHEDULE_KEY = 'repaymentSchedule';

/**
 * State machine (from backend audit of disbursements/service.py):
 *
 * Disbursement:
 *   No record (404)  → Admin has not triggered disbursement yet
 *   status="COMPLETED" → Funds disbursed, LoanAccount ACTIVE, schedule generated
 *   (No PENDING/PROCESSING states exist in the current backend)
 *
 * LoanAccount:
 *   "ACTIVE" → Account live, payments can be made
 *   "CLOSED" → outstanding_principal == 0 && outstanding_interest == 0 (set automatically)
 *
 * RepaymentSchedule (per installment):
 *   "PENDING" → Not yet paid
 *   "PARTIAL" → Partially paid
 *   "PAID"    → Fully paid
 *
 * IMPORTANT: The mobile app NEVER triggers disbursement.
 * POST /disbursements/.../disburse is an admin/system endpoint gated by
 * ENABLE_TEST_PAYMENT_FLOWS. The app only reads the resulting state.
 */

// Maximum number of automatic polls before handing control back to the user.
// 12 × 8s = ~96 seconds of auto-checking, then we show a manual "Check Again" button.
const MAX_DISBURSEMENT_POLLS = 12;

/**
 * useDisbursement — reads disbursement status for a given offer.
 *
 * Polling behaviour:
 *   - Active only while `screenActive` (user is on the disbursement screen).
 *   - Stops automatically once backend returns status="COMPLETED".
 *   - Caps at MAX_DISBURSEMENT_POLLS intervals — after that the hook returns
 *     `pollExhausted: true` so the screen can render a manual "Check Again" button.
 *   - 404 is treated as "not yet disbursed" (not an error).
 */
export function useDisbursement(offerId: string, screenActive: boolean) {
  const query = useQuery({
    queryKey: [DISBURSEMENT_KEY, offerId],
    queryFn: () => servicingApi.getDisbursement(offerId),
    enabled: !!offerId,
    refetchInterval: (q) => {
      if (!screenActive) return false;
      if (q.state.data?.status === 'COMPLETED') return false;
      // Stop automatic polling after the cap; screen will show manual button
      if ((q.state.dataUpdateCount ?? 0) >= MAX_DISBURSEMENT_POLLS) return false;
      return 8000;
    },
    // 404 = "no record yet" — not a real error, don't burn the retry budget
    retry: (failureCount, error: any) => {
      if (error?.response?.status === 404) return false;
      return failureCount < 2;
    },
  });

  const pollExhausted =
    !query.data &&
    (query.fetchStatus === 'idle') &&
    (query.failureCount > 0 || (query.dataUpdateCount ?? 0) >= MAX_DISBURSEMENT_POLLS);

  return { ...query, pollExhausted };
}

export function useMyLoanAccounts() {
  return useQuery({
    queryKey: LOAN_ACCOUNTS_KEY,
    queryFn: () => servicingApi.getMyLoanAccounts(),
  });
}

export function useRepaymentSchedule(accountId: string) {
  return useQuery({
    queryKey: [REPAYMENT_SCHEDULE_KEY, accountId],
    queryFn: () => servicingApi.getRepaymentSchedule(accountId),
    enabled: !!accountId,
  });
}
