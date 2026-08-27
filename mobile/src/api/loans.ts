import { api } from './client';
import { LoanProductResponse, LoanApplicationCreate, LoanApplicationResponse } from '../types/loans';

export const loansApi = {
  getAvailableProducts: async (): Promise<LoanProductResponse[]> => {
    const response = await api.get('/loan-products/available');
    return response.data;
  },

  getMyApplications: async (): Promise<LoanApplicationResponse[]> => {
    const response = await api.get('/loan-applications');
    return response.data;
  },

  getApplication: async (id: string): Promise<LoanApplicationResponse> => {
    const response = await api.get(`/loan-applications/${id}`);
    return response.data;
  },

  createApplication: async (data: LoanApplicationCreate): Promise<LoanApplicationResponse> => {
    const response = await api.post('/loan-applications', data);
    return response.data;
  },

  submitApplication: async (id: string): Promise<LoanApplicationResponse> => {
    const response = await api.post(`/loan-applications/${id}/submit`);
    return response.data;
  },
};
