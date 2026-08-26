import { api } from '../../services/api';
import { LenderMatchResponse } from './types';

export const lenderMatchingService = {
  getLenderMatches: async (applicationId: string): Promise<LenderMatchResponse[]> => {
    const response = await api.get(`/lender-matches/application/${applicationId}`);
    return response.data;
  },
};
