import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useBorrowerJourney } from '../../../hooks/api/useBorrowerJourney';
import { useAuthStore } from '../../../store/authStore';
import { Ban, Lock } from 'lucide-react';

export const CreditEligibilityPage: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { stage, journeyData, isLoading } = useBorrowerJourney();

  if (isLoading) return <div className="page-container"><p>Loading your credit profile...</p></div>;

  const credit = journeyData.credit;

  if (stage === 'NEEDS_KYC' || stage === 'KYC_UNDER_REVIEW') {
    return (
      <div className="page-container" style={{ maxWidth: '600px', margin: '4rem auto', textAlign: 'center' }}>
        <div className="card" style={{ padding: '3rem' }}>
          <Lock size={64} style={{ marginBottom: '1rem' }} aria-hidden="true" />
          <h2 style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Credit Locked</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
            Complete your KYC and wait for approval to unlock your credit limit.
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/dashboard')} style={{ padding: '0.75rem 2rem' }}>Return to Dashboard</button>
        </div>
      </div>
    );
  }

  if (!credit || credit.status !== 'ACTIVE') {
    return (
      <div className="page-container" style={{ maxWidth: '600px', margin: '4rem auto', textAlign: 'center' }}>
        <div className="card" style={{ padding: '3rem' }}>
          <Ban size={64} style={{ marginBottom: '1rem' }} aria-hidden="true" />
          <h2 style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>Credit Unavailable</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
            Your credit account is currently {credit?.status?.toLowerCase() || 'unavailable'}.
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/dashboard')} style={{ padding: '0.75rem 2rem' }}>Return to Dashboard</button>
        </div>
      </div>
    );
  }

  const approved = Number(credit.approved_limit);
  const used = Number(credit.outstanding_exposure);
  const available = Number(credit.available_credit);
  const percentUsed = approved > 0 ? (used / approved) * 100 : 0;
  const percentAvailable = approved > 0 ? (available / approved) * 100 : 0;

  return (
    <div className="page-container" style={{ maxWidth: '800px', margin: '0 auto', paddingTop: '2rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Credit Overview</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Manage your credit limits and utilization.</p>
      </div>

      <div className="card" style={{ padding: '2rem', marginBottom: '2rem', background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, rgba(37, 99, 235, 0.02) 100%)' }}>
        
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '3rem' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Total Approved Limit</p>
          <div style={{ fontSize: '3.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            ₹{approved.toLocaleString()}
          </div>
        </div>

        {/* Progress Bar Visualization */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.9rem', fontWeight: 600 }}>
            <span style={{ color: 'var(--text-secondary)' }}>Utilization</span>
            <span style={{ color: 'var(--text-primary)' }}>{Math.round(percentUsed)}% Used</span>
          </div>
          <div style={{ width: '100%', height: '16px', backgroundColor: 'var(--bg-secondary)', borderRadius: '8px', overflow: 'hidden', display: 'flex', border: '1px solid var(--border)' }}>
            <div style={{ width: `${percentUsed}%`, backgroundColor: 'var(--error)', transition: 'width 0.5s ease' }} />
            <div style={{ width: `${percentAvailable}%`, backgroundColor: 'var(--success)', transition: 'width 0.5s ease' }} />
          </div>
        </div>

        <div className="grid-responsive" style={{ gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          
          <div style={{ padding: '1.5rem', backgroundColor: 'var(--bg-primary)', borderRadius: '12px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: 'var(--error)' }} />
              <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Used Credit</span>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              ₹{used.toLocaleString()}
            </div>
            {used > 0 && (
              <button className="btn btn-secondary" style={{ marginTop: '1rem', width: '100%', fontSize: '0.9rem', padding: '0.5rem' }} onClick={() => navigate('/loans')}>
                View Active Loans
              </button>
            )}
          </div>

          <div style={{ padding: '1.5rem', backgroundColor: 'var(--bg-primary)', borderRadius: '12px', border: '1px solid var(--success)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: 'var(--success)' }} />
              <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>Available Credit</span>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--success)' }}>
              ₹{available.toLocaleString()}
            </div>
            <button className="btn btn-primary" style={{ marginTop: '1rem', width: '100%', fontSize: '0.9rem', padding: '0.5rem' }} onClick={() => navigate('/loan-application')}>
              Explore Loans
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};
