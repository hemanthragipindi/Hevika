import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { documentsApi } from '../api/documents';
import { PresignedUrlRequest, UploadConfirmRequest } from '../types/documents';

export const DOCUMENT_TYPES_QUERY_KEY = ['documentTypes'];
export const MY_DOCUMENTS_QUERY_KEY = ['myDocuments'];

export function useDocumentTypes() {
  return useQuery({
    queryKey: DOCUMENT_TYPES_QUERY_KEY,
    queryFn: () => documentsApi.getTypes(),
    staleTime: 60 * 60 * 1000, // 1 hour
  });
}

export function useMyDocuments() {
  return useQuery({
    queryKey: MY_DOCUMENTS_QUERY_KEY,
    queryFn: () => documentsApi.getMyDocuments(),
  });
}

export function useRequestPresignedUrl() {
  return useMutation({
    mutationFn: (data: PresignedUrlRequest) => documentsApi.getPresignedUrl(data),
  });
}

export function useUploadToS3() {
  return useMutation({
    mutationFn: ({
      presignedUrl,
      fileUri,
      contentType,
    }: {
      presignedUrl: string;
      fileUri: string;
      contentType: string;
    }) => documentsApi.uploadToS3(presignedUrl, fileUri, contentType),
  });
}

export function useConfirmUpload() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UploadConfirmRequest) => documentsApi.confirmUpload(data),
    onSuccess: () => {
      // Invalidate my documents to refresh the list after a successful upload
      queryClient.invalidateQueries({ queryKey: MY_DOCUMENTS_QUERY_KEY });
    },
  });
}
