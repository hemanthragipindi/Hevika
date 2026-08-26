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
    <div className="verification-summary glass-panel">
      <div className="summary-item">
        <span className="summary-label">Required</span>
        <span className="summary-value">{requiredCount} Documents</span>
      </div>
      <div className="summary-item">
        <span className="summary-label" style={{ color: '#34d399' }}>Verified</span>
        <span className="summary-value">{verifiedCount}</span>
      </div>
      <div className="summary-item">
        <span className="summary-label" style={{ color: '#fbbf24' }}>Pending</span>
        <span className="summary-value">{pendingCount}</span>
      </div>
      <div className="summary-item">
        <span className="summary-label" style={{ color: '#f87171' }}>Rejected</span>
        <span className="summary-value">{rejectedCount}</span>
      </div>
    </div>
  );
};
