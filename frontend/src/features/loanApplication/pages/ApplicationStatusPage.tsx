import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { loanApplicationService } from '../../../services/loanApplications';
import { LoanApplicationResponse } from '../types';

export const ApplicationStatusPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<LoanApplicationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const fetchApp = async () => {
      try {
        const data = await loanApplicationService.getApplication(id);
        setApplication(data);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to fetch application');
      } finally {
        setLoading(false);
      }
    };
    fetchApp();
  }, [id]);

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading application details...</p>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <div style={{ padding: '1rem', backgroundColor: 'var(--error-color)', color: 'white', borderRadius: '6px', marginBottom: '1rem' }}>
          {error || 'Application not found'}
        </div>
        <button onClick={() => navigate('/dashboard')} style={{ padding: '0.75rem 1.5rem', backgroundColor: 'var(--accent-primary)', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Return to Dashboard</button>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ marginBottom: '2rem' }}>
        <button 
          onClick={() => navigate('/dashboard')}
          style={{ padding: '0.5rem', backgroundColor: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <span>←</span> Back to Dashboard
        </button>
      </div>

      <div className="dashboard-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>Application Status</h1>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Application ID: {application.application_number || application.id}</p>
          </div>
          <div style={{ 
            padding: '0.5rem 1rem', 
            backgroundColor: application.status === 'SUBMITTED' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(107, 114, 128, 0.1)', 
            color: application.status === 'SUBMITTED' ? '#3b82f6' : 'var(--text-secondary)',
            borderRadius: '9999px',
            fontWeight: 600,
            fontSize: '0.875rem'
          }}>
            {application.status}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', color: 'var(--text-secondary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
            <span>Requested Amount</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 500, fontSize: '1.1rem' }}>₹{application.requested_amount}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
            <span>Requested Tenure</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 500, fontSize: '1.1rem' }}>{application.requested_tenure} months</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
            <span>Purpose</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{application.purpose || 'N/A'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Submitted At</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
              {application.submitted_at ? new Date(application.submitted_at).toLocaleString() : 'N/A'}
            </span>
          </div>
        </div>

        {application.status === 'SUBMITTED' && (
          <div style={{ marginTop: '2rem', padding: '1.5rem', backgroundColor: 'var(--bg-primary)', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>What's next?</h3>
            <p style={{ color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
              Your application has been successfully submitted and is currently being processed. You will be matched with available lenders shortly. Please check back later or wait for our notification.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
