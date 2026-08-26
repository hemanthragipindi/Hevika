import { api } from './api';
import { 
  LoanProductAvailable, 
  LoanApplicationCreate, 
  LoanApplicationResponse, 
  EligibilityResponse,
  DocumentResponse
} from '../features/loanApplication/types';

export const loanApplicationService = {
  getAvailableProducts: async (): Promise<LoanProductAvailable[]> => {
    const response = await api.get('/loan-products/available');
    return response.data;
  },

  getApplications: async (): Promise<LoanApplicationResponse[]> => {
    const response = await api.get('/loan-applications');
    return response.data;
  },

  createApplication: async (data: LoanApplicationCreate): Promise<LoanApplicationResponse> => {
    const response = await api.post('/loan-applications', data);
    return response.data;
  },

  getApplication: async (id: string): Promise<LoanApplicationResponse> => {
    const response = await api.get(`/loan-applications/${id}`);
    return response.data;
  },

  attachDocuments: async (id: string, documentIds: string[]): Promise<void> => {
    await api.post(`/loan-applications/${id}/documents`, { document_ids: documentIds });
  },


  previewEligibility: async (productId: string): Promise<EligibilityResponse> => {
    const response = await api.post('/eligibility/preview', { loan_product_id: productId });
    return response.data;
  },

  submitApplication: async (id: string): Promise<LoanApplicationResponse> => {
    const response = await api.post(`/loan-applications/${id}/submit`);
    return response.data;
  }
};
