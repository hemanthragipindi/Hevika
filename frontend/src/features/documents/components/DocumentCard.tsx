import React from 'react';
import { Document, DocumentType } from '../types';
import { DocumentStatusBadge } from './DocumentStatusBadge';
import { format } from 'date-fns';
import '../styles/documents.css';
import { Badge } from 'lucide-react';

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
    <div className="card stack-v" style={{ gap: '1rem', padding: '1.5rem' }}>
      <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div className="stack-h">
          <div className="document-icon" style={{ 
            width: '40px', height: '40px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', 
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem' 
          }}><Badge size={22} aria-hidden="true" /></div>
          <div>
            <h3 style={{ fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{docType?.name || 'Unknown Document'}</h3>
            {latestVersion && (
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0 0' }}>{latestVersion.original_filename}</p>
            )}
          </div>
        </div>
        <DocumentStatusBadge status={document.status} />
      </div>

      <div className="stack-v" style={{ gap: '0.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
        <div className="stack-h" style={{ justifyContent: 'space-between', fontSize: '0.875rem' }}>
          <span style={{ color: 'var(--text-secondary)' }}>Uploaded</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
            {format(new Date(document.created_at), 'MMM dd, yyyy')}
          </span>
        </div>
        {latestVersion && (
          <div className="stack-h" style={{ justifyContent: 'space-between', fontSize: '0.875rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Version</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{latestVersion.version_number}</span>
          </div>
        )}
      </div>

      {document.status === 'REJECTED' && (
        <div style={{ marginTop: '0.5rem', padding: '0.75rem', background: 'rgba(239, 68, 68, 0.05)', border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: 'var(--radius-md)', color: '#fca5a5', fontSize: '0.875rem' }}>
          Reason: Document is unclear or expired. Please upload a valid copy.
        </div>
      )}

      <div className="stack-h" style={{ marginTop: '0.5rem' }}>
        <button className="btn btn-secondary" style={{ flex: 1, padding: '0.5rem' }}>View</button>
        {document.status !== 'VERIFIED' && (
          <button className="btn btn-secondary" style={{ flex: 1, padding: '0.5rem' }}>Replace</button>
        )}
      </div>
    </div>
  );
};
