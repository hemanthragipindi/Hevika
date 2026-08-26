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
        return 'badge-warning';
      case 'VERIFIED':
        return 'badge-success';
      case 'REJECTED':
        return 'badge-error';
      case 'UPLOADED':
        return 'badge-info';
      default:
        return 'badge-neutral';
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
