import { ClipboardPen } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoanApplicationResponse } from '../types';
import { loanApplicationService } from '../../../services/loanApplications';
import { ApplicationCard } from '../components/ApplicationCard';

export const MyApplicationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('ALL');

  useEffect(() => {
    let mounted = true;
    loanApplicationService.getApplications()
      .then(data => {
        if (mounted) {
          // Sort by newest first
          setApplications(data.sort((a, b) => {
            const dateA = a.submitted_at ? new Date(a.submitted_at).getTime() : Date.now();
            const dateB = b.submitted_at ? new Date(b.submitted_at).getTime() : Date.now();
            return dateB - dateA;
          }));
          setLoading(false);
        }
      })
      .catch(err => {
        if (mounted) {
          setError(err.message || 'Failed to load applications');
          setLoading(false);
        }
      });
    return () => { mounted = false; };
  }, []);

  const filteredApplications = applications.filter(app => {
    if (filter === 'ALL') return true;
    if (filter === 'ACTIVE') {
      return ['DRAFT', 'SUBMITTED', 'MATCHED', 'OFFER_AVAILABLE'].includes(app.status);
    }
    if (filter === 'COMPLETED') {
      return ['OFFER_ACCEPTED', 'REJECTED'].includes(app.status);
    }
    return app.status === filter;
  });

  if (loading) {
    return (
      <div style={{ padding: '24px', color: '#f8fafc', textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto 16px', width: '32px', height: '32px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        Loading your applications...
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '24px', color: '#ef4444', textAlign: 'center' }}>
        <p>Error: {error}</p>
        <button 
          onClick={() => window.location.reload()}
          style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', marginTop: '12px' }}
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ margin: 0, color: '#f8fafc', fontSize: '1.75rem', fontWeight: 600 }}>My Applications</h1>
        <button 
          onClick={() => navigate('/loan-application')}
          style={{ 
            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
            color: 'white', 
            border: 'none', 
            padding: '10px 20px', 
            borderRadius: '8px', 
            cursor: 'pointer',
            fontWeight: 600,
            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
          }}
        >
          + New Loan
        </button>
      </div>

      {applications.length > 0 && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', overflowX: 'auto', paddingBottom: '8px' }}>
          {['ALL', 'ACTIVE', 'COMPLETED'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                background: filter === f ? 'rgba(59, 130, 246, 0.2)' : 'rgba(30, 41, 59, 0.6)',
                border: `1px solid ${filter === f ? '#3b82f6' : 'rgba(255,255,255,0.1)'}`,
                color: filter === f ? '#60a5fa' : '#94a3b8',
                padding: '6px 16px',
                borderRadius: '20px',
                cursor: 'pointer',
                fontWeight: 500,
                fontSize: '0.85rem',
                whiteSpace: 'nowrap',
                transition: 'all 0.2s ease'
              }}
            >
              {f.charAt(0) + f.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      )}

      {filteredApplications.length === 0 ? (
        <div style={{ 
          background: 'rgba(30, 41, 59, 0.5)', 
          borderRadius: '12px', 
          padding: '48px 24px', 
          textAlign: 'center',
          border: '1px dashed rgba(255,255,255,0.1)'
        }}>
          <ClipboardPen size={48} style={{ marginBottom: '16px', opacity: 0.5 }} aria-hidden="true" />
          <h3 style={{ color: '#f8fafc', margin: '0 0 8px 0' }}>No applications found</h3>
          <p style={{ color: '#94a3b8', margin: 0 }}>
            {filter === 'ALL' 
              ? "You haven't applied for any loans yet." 
              : `No applications match the '${filter}' filter.`}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {filteredApplications.map(app => (
            <ApplicationCard key={app.id} application={app} />
          ))}
        </div>
      )}
    </div>
  );
};
