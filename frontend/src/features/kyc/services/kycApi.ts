import { api } from '../../../services/api';

export interface KycVerificationAttemptResponse {
  id: string;
  kyc_record_id: string;
  provider_id: string;
  reference_id?: string;
  status: string;
  result?: Record<string, any>;
  error_code?: string;
  created_at: string;
}

export interface KycRecordResponse {
  id: string;
  user_id: string;
  kyc_type: string;
  status: string;
  document_id?: string;
  verified_at?: string;
  extracted_data?: Record<string, any>;
  match_result?: Record<string, any>;
  attempts?: KycVerificationAttemptResponse[];
}

export interface KycDocumentRequest {
  kyc_type: string;
  document_id: string;
  provider?: string;
}

export const kycApi = {
  getMyKyc: async (): Promise<KycRecordResponse[]> => {
    const response = await api.get<KycRecordResponse[]>('/kyc/me');
    return response.data;
  },

  submitDocument: async (data: KycDocumentRequest): Promise<KycRecordResponse> => {
    const response = await api.post<KycRecordResponse>('/kyc/documents', data);
    return response.data;
  },
  
  submitKyc: async (): Promise<{ success: boolean; status: string }> => {
    const response = await api.post<{ success: boolean; status: string }>('/kyc/submit');
    return response.data;
  },

  removeDocument: async (kycType: string): Promise<{ success: boolean; message: string }> => {
    const response = await api.delete<{ success: boolean; message: string }>(`/kyc/documents/${kycType}`);
    return response.data;
  }
};
