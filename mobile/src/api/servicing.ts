import { api } from './client';
import {
  DisbursementResponse,
  LoanAccountResponse,
  RepaymentScheduleResponse,
} from '../types/servicing';

/**
 * Servicing API — borrower read-only operations.
 *
 * NOTE: The POST /disbursements/offer/{id}/disburse endpoint is NOT exposed
 * here. That is an admin/system operation gated by ENABLE_TEST_PAYMENT_FLOWS
 * on the backend. The mobile app only reads disbursement state.
 *
 * NOTE: processPayment() is intentionally excluded from this file.
 * It will live in payments.ts when Milestone 3.8 is implemented.
 */
export const servicingApi = {
  // GET /disbursements/offer/{offerId}
  // Returns 404 if disbursement has not been triggered yet.
  getDisbursement: async (offerId: string): Promise<DisbursementResponse> => {
    const response = await api.get(`/disbursements/offer/${offerId}`);
    return response.data;
  },

  // GET /loan-accounts/
  getMyLoanAccounts: async (): Promise<LoanAccountResponse[]> => {
    const response = await api.get('/loan-accounts/');
    return response.data;
  },

  // GET /loan-accounts/{accountId}/schedule
  getRepaymentSchedule: async (accountId: string): Promise<RepaymentScheduleResponse[]> => {
    const response = await api.get(`/loan-accounts/${accountId}/schedule`);
    return response.data;
  },
};
