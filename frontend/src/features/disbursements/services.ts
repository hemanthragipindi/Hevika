import { api } from '../../services/api';
import { DisbursementResponse } from './types';

export const disbursementsService = {
  getDisbursementByOffer: async (offerId: string): Promise<DisbursementResponse> => {
    const response = await api.get(`/disbursements/offer/${offerId}`);
    return response.data;
  },

  // Used strictly for mock/demonstration purposes
  processDisbursement: async (offerId: string): Promise<DisbursementResponse> => {
    const response = await api.post(`/disbursements/offer/${offerId}/disburse`);
    return response.data;
  }
};
