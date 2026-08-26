import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoanApplicationResponse } from '../types';
import { loanApplicationService } from '../../../services/loanApplications';

interface ApplicationCardProps {
  application: LoanApplicationResponse;
}

export const ApplicationCard: React.FC<ApplicationCardProps> = ({ application }) => {
  const navigate = useNavigate();
  const [productName, setProductName] = useState<string>('Loading...');

  useEffect(() => {
    let mounted = true;
    loanApplicationService.getAvailableProducts()
      .then(products => {
        if (!mounted) return;
        const product = products.find(p => p.id === application.loan_product_id);
        setProductName(product?.name || 'Unknown Product');
      })
      .catch(() => {
        if (mounted) setProductName('Unknown Product');
      });
    return () => { mounted = false; };
  }, [application.loan_product_id]);

  const handleViewDetails = () => {
    navigate(`/loan-applications/${application.id}`);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'var(--text-muted, #94a3b8)';
      case 'SUBMITTED': return 'var(--primary-color, #3b82f6)';
      case 'MATCHED': return 'var(--accent-color, #0ea5e9)';
      case 'OFFER_AVAILABLE': return 'var(--success-color, #22c55e)';
      case 'OFFER_ACCEPTED': return 'var(--success-color, #22c55e)';
      case 'REJECTED': return 'var(--error-color, #ef4444)';
      default: return 'var(--text-primary, #f8fafc)';
    }
  };

  return (
    <div 
      className="application-card"
      style={{
        background: 'rgba(30, 41, 59, 0.7)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '16px',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        cursor: 'pointer',
        transition: 'transform 0.2s ease, border-color 0.2s ease'
      }}
      onClick={handleViewDetails}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'none';
        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h3 style={{ margin: '0 0 4px 0', fontSize: '1.1rem', color: '#f8fafc' }}>{productName}</h3>
          <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>ID: {application.application_number}</span>
        </div>
        <div style={{ 
          background: 'rgba(15, 23, 42, 0.6)', 
          padding: '4px 10px', 
          borderRadius: '16px',
          border: `1px solid ${getStatusColor(application.status)}`,
          color: getStatusColor(application.status),
          fontSize: '0.75rem',
          fontWeight: 600,
          letterSpacing: '0.05em'
        }}>
          {application.status.replace('_', ' ')}
        </div>
      </div>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
        <div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '2px' }}>Amount</div>
          <div style={{ fontSize: '1rem', fontWeight: 600, color: '#f8fafc' }}>
            ${application.requested_amount.toLocaleString()}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '2px' }}>Tenure</div>
          <div style={{ fontSize: '1rem', fontWeight: 600, color: '#f8fafc' }}>
            {application.requested_tenure} months
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: '2px' }}>Last Updated</div>
          <div style={{ fontSize: '0.9rem', color: '#f8fafc' }}>
            {application.submitted_at 
              ? new Date(application.submitted_at).toLocaleDateString()
              : 'Draft'}
          </div>
        </div>
      </div>
    </div>
  );
};
