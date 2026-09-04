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
    const formData = new FormData();
    formData.append('document_type_code', documentTypeCode);
    formData.append('file', file);

    const { data: document } = await api.post<Document>('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return document;
  },

  getViewUrl: async (documentId: string): Promise<{ url: string; mime_type: string }> => {
    const response = await api.get<{ url: string; mime_type: string }>(`/documents/${documentId}/view`);
    return response.data;
  },
};
