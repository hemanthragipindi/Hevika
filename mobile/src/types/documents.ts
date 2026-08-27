export interface DocumentTypeResponse {
  id: string;
  code: string;
  name: string;
  description?: string;
  is_active: boolean;
}

export interface DocumentVersionResponse {
  id: string;
  document_id: string;
  version_number: number;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  created_at: string;
}

export interface DocumentResponse {
  id: string;
  user_id: string;
  document_type_id: string;
  status: string;
  created_at: string;
  updated_at: string;
  versions: DocumentVersionResponse[];
}

export interface PresignedUrlRequest {
  filename: string;
  document_type_code: string;
  file_size_bytes: number;
  content_type: string;
}

export interface PresignedUrlResponse {
  document_id: string;
  version_id: string;
  storage_key: string;
  presigned_url: string;
  expires_in: number;
}

export interface UploadConfirmRequest {
  document_id: string;
  version_id: string;
}
