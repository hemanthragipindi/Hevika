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
    // 1. Request presigned URL
    const presignedReq: PresignedUrlRequest = {
      filename: file.name,
      document_type_code: documentTypeCode,
      file_size_bytes: file.size,
      content_type: file.type,
    };
    
    const { data: presignedData } = await api.post<PresignedUrlResponse>('/documents/presigned-url', presignedReq);

    // 2. Upload file to S3 using native fetch (bypassing axios to avoid injecting Auth headers)
    const uploadResponse = await fetch(presignedData.presigned_url, {
      method: 'PUT',
      body: file,
      headers: {
        'Content-Type': file.type,
      },
    });

    if (!uploadResponse.ok) {
      throw new Error(`Failed to upload file to storage: ${uploadResponse.statusText}`);
    }

    // 3. Confirm upload with backend
    const { data: document } = await api.post<Document>('/documents/confirm-upload', {
      document_id: presignedData.document_id,
      version_id: presignedData.version_id,
    });

    return document;
  },

  getViewUrl: async (documentId: string): Promise<string> => {
    const response = await api.get<{ url: string }>(`/documents/${documentId}/view`);
    return response.data.url;
  },
};
