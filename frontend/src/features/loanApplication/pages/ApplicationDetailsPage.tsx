import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LoanApplicationResponse } from '../types';
import { loanApplicationService } from '../../../services/loanApplications';
import { ApplicationSummary } from '../components/ApplicationSummary';

export const ApplicationDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [application, setApplication] = useState<LoanApplicationResponse | null>(null);
  const [productName, setProductName] = useState<string>('Loading...');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    if (!id) return;
    
    Promise.all([
      loanApplicationService.getApplication(id),
      loanApplicationService.getAvailableProducts()
    ])
      .then(([app, products]) => {
        if (mounted) {
          setApplication(app);
          const product = products.find(p => p.id === app.loan_product_id);
          setProductName(product?.name || 'Unknown Product');
          setLoading(false);
        }
      })
      .catch(err => {
        if (mounted) {
          setError(err.message || 'Failed to load application details');
          setLoading(false);
        }
      });
      
    return () => { mounted = false; };
  }, [id]);

  if (loading) {
    return (
      <div style={{ padding: '24px', color: '#f8fafc', textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto 16px', width: '32px', height: '32px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        Loading details...
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div style={{ padding: '24px', color: '#ef4444', textAlign: 'center' }}>
        <p>Error: {error || 'Application not found'}</p>
        <button 
          onClick={() => navigate('/loans')}
          style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', marginTop: '12px' }}
        >
          Back to My Applications
        </button>
      </div>
    );
  }

  // Determine actions based on status
  const renderActions = () => {
    switch (application.status) {
      case 'DRAFT':
        return (
          <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
            <button 
              onClick={() => navigate('/loan-application')}
              style={{
                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                color: 'white', border: 'none', padding: '12px 24px', borderRadius: '8px',
                fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
                flex: 1
              }}
            >
              Continue Application
            </button>
          </div>
        );
      case 'SUBMITTED':
      case 'MATCHED':
        return (
          <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
            <button 
              onClick={() => navigate(`/loan-applications/${application.id}/matches`)}
              style={{
                background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)',
                color: 'white', border: 'none', padding: '12px 24px', borderRadius: '8px',
                fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 12px rgba(14, 165, 233, 0.3)',
                flex: 1
              }}
            >
              View Lender Matches
            </button>
          </div>
        );
      case 'OFFER_AVAILABLE':
        return (
          <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
            <button 
              onClick={() => navigate(`/loan-applications/${application.id}/offers`)}
              style={{
                background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                color: 'white', border: 'none', padding: '12px 24px', borderRadius: '8px',
                fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3)',
                flex: 1
              }}
            >
              Review Loan Offers
            </button>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
      <button 
        onClick={() => navigate('/loans')}
        style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}
      >
        ← Back to Applications
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ margin: 0, color: '#f8fafc', fontSize: '1.75rem', fontWeight: 600 }}>Application Details</h1>
        <div style={{ 
          background: 'rgba(15, 23, 42, 0.6)', 
          padding: '6px 12px', 
          borderRadius: '16px',
          border: '1px solid rgba(255,255,255,0.1)',
          color: '#f8fafc',
          fontSize: '0.85rem',
          fontWeight: 600,
        }}>
          Status: <span style={{ color: '#3b82f6' }}>{application.status.replace('_', ' ')}</span>
        </div>
      </div>

      <ApplicationSummary application={application} productName={productName} />

      {renderActions()}
    </div>
  );
};
