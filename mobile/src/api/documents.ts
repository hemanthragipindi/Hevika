import { api } from './client';
import axios from 'axios';
import {
  DocumentResponse,
  DocumentTypeResponse,
  PresignedUrlRequest,
  PresignedUrlResponse,
  UploadConfirmRequest,
} from '../types/documents';

export const documentsApi = {
  getTypes: async (): Promise<DocumentTypeResponse[]> => {
    const response = await api.get('/documents/types');
    return response.data;
  },

  getMyDocuments: async (): Promise<DocumentResponse[]> => {
    const response = await api.get('/documents/');
    return response.data;
  },

  getPresignedUrl: async (data: PresignedUrlRequest): Promise<PresignedUrlResponse> => {
    const response = await api.post('/documents/presigned-url', data);
    return response.data;
  },

  uploadToS3: async (presignedUrl: string, fileUri: string, contentType: string) => {
    // React Native's fetch is capable of handling file uploads directly from URIs
    // using the file:// protocol if wrapped correctly.
    // However, a robust approach is to fetch the blob first, then put it to S3.
    const fileResponse = await fetch(fileUri);
    const blob = await fileResponse.blob();

    // Use a standard fetch or axios PUT to upload the blob
    // Do NOT use the interceptor `api` here because we shouldn't send our Authorization header to S3
    await axios.put(presignedUrl, blob, {
      headers: {
        'Content-Type': contentType,
      },
    });
  },

  confirmUpload: async (data: UploadConfirmRequest): Promise<DocumentResponse> => {
    const response = await api.post('/documents/confirm-upload', data);
    return response.data;
  },
};
