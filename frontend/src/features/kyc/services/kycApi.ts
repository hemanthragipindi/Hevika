import { api } from '../../../services/api';

export interface KycRecordResponse {
  id: string;
  user_id: string;
  kyc_type: string;
  status: string;
  document_id?: string;
  verified_at?: string;
}

export interface KycVerificationRequest {
  kyc_type: string;
  document_id?: string;
}

export const kycApi = {
  getMyKyc: async (): Promise<KycRecordResponse[]> => {
    const response = await api.get<KycRecordResponse[]>('/kyc/me');
    return response.data;
  },

  submitKyc: async (data: KycVerificationRequest): Promise<KycRecordResponse> => {
    const response = await api.post<KycRecordResponse>('/kyc/submit', data);
    return response.data;
  },
};
