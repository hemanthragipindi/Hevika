import { api } from '../../services/api';
import { LoanOfferResponse } from './types';

export const loanOffersService = {
  getLoanOffers: async (applicationId: string): Promise<LoanOfferResponse[]> => {
    const response = await api.get(`/loan-offers/application/${applicationId}`);
    return response.data;
  },
  
  acceptOffer: async (offerId: string): Promise<LoanOfferResponse> => {
    const response = await api.post(`/loan-offers/${offerId}/accept`);
    return response.data;
  }
};
