import { api } from '../../services/api';
import { Document, DocumentType } from './types';

interface PresignedUrlRequest {
  filename: string;
  document_type_code: string;
  file_size_bytes: number;
  content_type: string;
}

interface PresignedUrlResponse {
  document_id: string;
  version_id: string;
  storage_key: string;
  presigned_url: string;
  expires_in: number;
}

export const documentsService = {
  getTypes: async (): Promise<DocumentType[]> => {
    const response = await api.get('/documents/types');
    return response.data;
  },

  getDocuments: async (): Promise<Document[]> => {
    const response = await api.get('/documents/');
    return response.data;
  },

  uploadDocument: async (documentTypeCode: string, file: File): Promise<Document> => {
    // Step 1: Get presigned URL
    const initRequest: PresignedUrlRequest = {
      filename: file.name,
      document_type_code: documentTypeCode,
      file_size_bytes: file.size,
      content_type: file.type || 'application/octet-stream',
    };
    
    const initResponse = await api.post<PresignedUrlResponse>('/documents/presigned-url', initRequest);
    const presignedData = initResponse.data;

    // Step 2: Upload directly to S3
    const uploadResponse = await fetch(presignedData.presigned_url, {
      method: 'PUT',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
      },
      body: file,
    });

    if (!uploadResponse.ok) {
      throw new Error('Failed to upload file to storage provider');
    }

    // Step 3: Confirm upload with backend
    const confirmResponse = await api.post<Document>('/documents/confirm-upload', {
      document_id: presignedData.document_id,
      version_id: presignedData.version_id,
    });
    
    return confirmResponse.data;
  },
};
