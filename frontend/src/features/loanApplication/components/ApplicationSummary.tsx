import React from 'react';
import { LoanApplicationResponse } from '../types';

interface ApplicationSummaryProps {
  application: LoanApplicationResponse;
  productName: string;
}

export const ApplicationSummary: React.FC<ApplicationSummaryProps> = ({ application, productName }) => {
  return (
    <div style={{
      background: 'rgba(30, 41, 59, 0.7)',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      borderRadius: '12px',
      padding: '24px',
      marginBottom: '24px',
      backdropFilter: 'blur(10px)'
    }}>
      <h2 style={{ margin: '0 0 16px 0', fontSize: '1.25rem', color: '#f8fafc', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px' }}>
        Application Summary
      </h2>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
        <div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '4px' }}>Product</div>
          <div style={{ fontSize: '1rem', fontWeight: 500, color: '#f8fafc' }}>{productName}</div>
        </div>
        
        <div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '4px' }}>Requested Amount</div>
          <div style={{ fontSize: '1rem', fontWeight: 600, color: '#3b82f6' }}>
            ${application.requested_amount.toLocaleString()}
          </div>
        </div>
        
        <div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '4px' }}>Tenure</div>
          <div style={{ fontSize: '1rem', fontWeight: 500, color: '#f8fafc' }}>
            {application.requested_tenure} months
          </div>
        </div>
        
        <div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '4px' }}>Application Number</div>
          <div style={{ fontSize: '0.9rem', color: '#e2e8f0', fontFamily: 'monospace' }}>
            {application.application_number}
          </div>
        </div>
        
        {application.purpose && (
          <div style={{ gridColumn: '1 / -1' }}>
            <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '4px' }}>Purpose</div>
            <div style={{ fontSize: '0.95rem', color: '#e2e8f0', lineHeight: 1.5 }}>
              {application.purpose}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
