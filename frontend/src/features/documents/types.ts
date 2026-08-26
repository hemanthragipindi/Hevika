export interface DocumentType {
  id: string;
  code: string;
  name: string;
  description?: string;
  is_active: boolean;
}

export interface DocumentVersion {
  id: string;
  document_id: string;
  version_number: number;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  created_at: string;
}

export interface Document {
  id: string;
  user_id: string;
  document_type_id: string;
  status: string; // PENDING, UNDER_REVIEW, VERIFIED, REJECTED
  created_at: string;
  updated_at: string;
  versions: DocumentVersion[];
}
