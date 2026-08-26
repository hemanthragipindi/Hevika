import React from 'react';
import '../styles/documents.css';

interface DocumentStatusBadgeProps {
  status: string;
}

export const DocumentStatusBadge: React.FC<DocumentStatusBadgeProps> = ({ status }) => {
  const getStatusClass = (status: string) => {
    switch (status.toUpperCase()) {
      case 'PENDING':
      case 'UNDER_REVIEW':
        return 'status-under_review';
      case 'VERIFIED':
        return 'status-verified';
      case 'REJECTED':
        return 'status-rejected';
      case 'UPLOADED':
        return 'status-uploaded';
      default:
        return 'status-pending';
    }
  };

  const getStatusText = (status: string) => {
    return status.replace('_', ' ').toUpperCase();
  };

  return (
    <span className={`status-badge ${getStatusClass(status)}`}>
      {getStatusText(status)}
    </span>
  );
};
