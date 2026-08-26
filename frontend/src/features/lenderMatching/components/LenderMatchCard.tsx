import React from 'react';
import { LenderMatchResponse } from '../types';
import { PublicLender } from '../../lenders/types';

interface LenderMatchCardProps {
  match: LenderMatchResponse;
  lender?: PublicLender;
}

export const LenderMatchCard: React.FC<LenderMatchCardProps> = ({ match, lender }) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'MATCHED': return 'var(--accent-color, #0ea5e9)';
      case 'ACCEPTED': return 'var(--success-color, #22c55e)';
      case 'REJECTED': return 'var(--error-color, #ef4444)';
      default: return 'var(--text-muted, #94a3b8)';
    }
  };

  return (
    <div style={{
      background: 'rgba(30, 41, 59, 0.7)',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      borderRadius: '12px',
      padding: '20px',
      marginBottom: '16px',
      backdropFilter: 'blur(10px)',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h3 style={{ margin: '0 0 4px 0', fontSize: '1.2rem', color: '#f8fafc' }}>
            {lender?.name || 'Loading Lender...'}
          </h3>
          <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
            Matched on {new Date(match.matched_at).toLocaleDateString()}
          </span>
        </div>
        <div style={{ 
          background: 'rgba(15, 23, 42, 0.6)', 
          padding: '6px 12px', 
          borderRadius: '16px',
          border: `1px solid ${getStatusColor(match.status)}`,
          color: getStatusColor(match.status),
          fontSize: '0.8rem',
          fontWeight: 600,
          letterSpacing: '0.05em'
        }}>
          {match.status}
        </div>
      </div>
      
      {match.status === 'REJECTED' && match.rejection_reason && (
        <div style={{ 
          marginTop: '8px', 
          padding: '12px', 
          background: 'rgba(239, 68, 68, 0.1)', 
          borderLeft: '4px solid #ef4444',
          borderRadius: '0 8px 8px 0'
        }}>
          <div style={{ fontSize: '0.85rem', color: '#fca5a5', fontWeight: 600, marginBottom: '4px' }}>
            Rejection Reason
          </div>
          <div style={{ fontSize: '0.9rem', color: '#f8fafc' }}>
            {match.rejection_reason}
          </div>
        </div>
      )}
    </div>
  );
};
