import React from 'react';
import { Document, DocumentType } from '../types';
import '../styles/documents.css';

interface VerificationSummaryProps {
  documents: Document[];
  documentTypes: DocumentType[];
}

export const VerificationSummary: React.FC<VerificationSummaryProps> = ({ documents, documentTypes }) => {
  const verifiedCount = documents.filter(d => d.status === 'VERIFIED').length;
  const pendingCount = documents.filter(d => ['PENDING', 'UNDER_REVIEW', 'UPLOADED'].includes(d.status)).length;
  const rejectedCount = documents.filter(d => d.status === 'REJECTED').length;
  const requiredCount = documentTypes.length; // Assuming all active types are required for simplicity, adjust as needed

  return (
    <div className="card grid-responsive" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
      <div className="stack-v" style={{ gap: '0.25rem' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Required</span>
        <span style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)' }}>{requiredCount} Documents</span>
      </div>
      <div className="stack-v" style={{ gap: '0.25rem' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--success)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Verified</span>
        <span style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)' }}>{verifiedCount}</span>
      </div>
      <div className="stack-v" style={{ gap: '0.25rem' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--warning)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pending</span>
        <span style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)' }}>{pendingCount}</span>
      </div>
      <div className="stack-v" style={{ gap: '0.25rem' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--error)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Rejected</span>
        <span style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)' }}>{rejectedCount}</span>
      </div>
    </div>
  );
};
