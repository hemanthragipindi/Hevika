import { api } from './client';
import { LenderMatchResponse, LoanOfferResponse, PublicLenderResponse } from '../types/lending';

export const lendingApi = {
  // GET /lenders/public — no auth, returns { id, name }[]
  getPublicLenders: async (): Promise<PublicLenderResponse[]> => {
    const response = await api.get('/lenders/public');
    return response.data;
  },

  // GET /lender-matches/application/{id} — borrower sees their matches
  getMatches: async (applicationId: string): Promise<LenderMatchResponse[]> => {
    const response = await api.get(`/lender-matches/application/${applicationId}`);
    return response.data;
  },

  // GET /loan-offers/application/{id} — borrower sees offers for their application
  getOffers: async (applicationId: string): Promise<LoanOfferResponse[]> => {
    const response = await api.get(`/loan-offers/application/${applicationId}`);
    return response.data;
  },

  // POST /loan-offers/{id}/accept — borrower accepts a specific offer
  acceptOffer: async (offerId: string): Promise<LoanOfferResponse> => {
    const response = await api.post(`/loan-offers/${offerId}/accept`);
    return response.data;
  },
};
