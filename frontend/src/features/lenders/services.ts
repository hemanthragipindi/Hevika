import { api } from '../../services/api';
import { PublicLender } from './types';

export const lendersService = {
  getPublicLenders: async (): Promise<PublicLender[]> => {
    const response = await api.get('/lenders/public');
    return response.data;
  },
};
