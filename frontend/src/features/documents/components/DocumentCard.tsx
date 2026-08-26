import React from 'react';
import { Document, DocumentType } from '../types';
import { DocumentStatusBadge } from './DocumentStatusBadge';
import { format } from 'date-fns';
import '../styles/documents.css';

interface DocumentCardProps {
  document: Document;
  documentTypes: DocumentType[];
}

export const DocumentCard: React.FC<DocumentCardProps> = ({ document, documentTypes }) => {
  const docType = documentTypes.find(t => t.id === document.document_type_id);
  const latestVersion = document.versions?.length > 0 
    ? document.versions.reduce((prev, current) => (prev.version_number > current.version_number) ? prev : current)
    : null;

  return (
    <div className="document-card glass-panel">
      <div className="document-card-header">
        <div className="document-type-info">
          <div className="document-icon">🪪</div>
          <div>
            <h3 className="document-title">{docType?.name || 'Unknown Document'}</h3>
            {latestVersion && (
              <p className="document-subtitle">{latestVersion.original_filename}</p>
            )}
          </div>
        </div>
        <DocumentStatusBadge status={document.status} />
      </div>

      <div className="document-details">
        <div className="detail-row">
          <span className="detail-label">Uploaded</span>
          <span className="detail-value">
            {format(new Date(document.created_at), 'MMM dd, yyyy')}
          </span>
        </div>
        {latestVersion && (
          <div className="detail-row">
            <span className="detail-label">Version</span>
            <span className="detail-value">{latestVersion.version_number}</span>
          </div>
        )}
      </div>

      {document.status === 'REJECTED' && (
        <div className="rejected-reason">
          Reason: Document is unclear or expired. Please upload a valid copy.
        </div>
      )}

      <div className="document-actions">
        <button className="btn-secondary">View</button>
        {document.status !== 'VERIFIED' && (
          <button className="btn-secondary">Replace</button>
        )}
      </div>
    </div>
  );
};
