import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import { useBorrowerJourney } from '../../../hooks/api/useBorrowerJourney';
import '../styles/dashboard.css';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { stage, journeyData, isLoading } = useBorrowerJourney();

  if (isLoading) {
    return <div style={{ padding: '3rem', textAlign: 'center' }}>Loading your dashboard...</div>;
  }

  const renderJourneyTracker = () => {
    const steps = [
      { id: 'kyc', label: 'KYC completed', done: stage !== 'NEEDS_KYC' && stage !== 'KYC_UNDER_REVIEW' },
      { id: 'credit', label: 'Credit approved', done: stage !== 'NEEDS_KYC' && stage !== 'KYC_UNDER_REVIEW' && stage !== 'CREDIT_AVAILABLE' && journeyData.credit?.status === 'ACTIVE' },
      { id: 'loan', label: 'Choose a loan', done: stage === 'DISBURSEMENT_PROCESSING' || stage === 'ACTIVE_LOAN' },
      { id: 'funds', label: 'Receive your funds', done: stage === 'ACTIVE_LOAN' }
    ];

    return (
      <div className="card" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
        <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Your Journey</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {steps.map(s => (
            <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: s.done ? 'var(--success)' : 'var(--text-secondary)' }}>
              <span style={{ fontSize: '1.25rem' }}>{s.done ? '✓' : '○'}</span>
              <span style={{ fontWeight: 500, color: s.done ? 'var(--text-primary)' : 'var(--text-secondary)' }}>{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderActivePhase = () => {
    switch (stage) {
      case 'NEEDS_KYC':
        return (
          <div className="card hero-card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '0.5rem', fontSize: '2rem' }}>Good morning 👋</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '1.1rem' }}>Complete your KYC to unlock your credit journey.</p>
            <button className="btn btn-primary" onClick={() => navigate('/kyc')} style={{ padding: '0.75rem 2rem', fontSize: '1.1rem' }}>Complete KYC</button>
          </div>
        );

      case 'KYC_UNDER_REVIEW':
        return (
          <div className="card hero-card" style={{ marginBottom: '2rem', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
            <h2 style={{ marginBottom: '0.5rem', fontSize: '1.5rem' }}>KYC Under Review ⏳</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
              We're reviewing your documents. We'll notify you once your review is complete.
            </p>
          </div>
        );

      case 'CREDIT_AVAILABLE': {
        const credit = journeyData.credit;
        if (!credit) return null;
        return (
          <div className="card hero-card" style={{ marginBottom: '2rem', background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(37, 99, 235, 0.05) 100%)', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
            <h2 style={{ fontSize: '1.75rem', marginBottom: '1.5rem' }}>Good morning 👋</h2>
            
            <p style={{ color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>Your available credit</p>
            <div style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              ₹{Number(credit.available_credit).toLocaleString()}
            </div>
            <div style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
              Approved limit ₹{Number(credit.approved_limit).toLocaleString()}
            </div>
            
            <div style={{ width: '100%', maxWidth: '400px', marginBottom: '2rem', background: 'var(--bg-primary)', padding: '1.5rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Used</span>
                <span style={{ fontWeight: 600 }}>₹{Number(credit.outstanding_exposure).toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.75rem', borderTop: '1px dashed var(--border)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Available</span>
                <span style={{ fontWeight: 700, color: 'var(--success)' }}>₹{Number(credit.available_credit).toLocaleString()}</span>
              </div>
            </div>

            <button 
              className="btn btn-primary" 
              onClick={() => navigate('/loan-application')}
              style={{ padding: '0.75rem 2rem', fontSize: '1.1rem' }}
            >
              Explore Loans
            </button>
          </div>
        );
      }

      case 'LOAN_APPLICATION':
      case 'LOAN_MATCHING':
      case 'OFFER_AVAILABLE':
      case 'DISBURSEMENT_PROCESSING': {
        const app = journeyData.applications.find((a: any) => a.status !== 'CLOSED' && a.status !== 'REJECTED' && a.status !== 'WITHDRAWN');
        const amount = app ? Number(app.requested_amount) : 0;
        
        return (
          <div className="card hero-card" style={{ marginBottom: '2rem', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.05) 100%)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
            <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Your Loan Application</h2>
            <div style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '2rem' }}>₹{amount.toLocaleString()}</div>
            
            <div style={{ background: 'var(--bg-primary)', padding: '1.5rem', borderRadius: '12px', width: '100%', maxWidth: '400px', border: '1px solid var(--border)', textAlign: 'left' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', color: 'var(--text-secondary)' }}>
                <span style={{ color: 'var(--success)' }}>✓</span> Application submitted
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', color: 'var(--text-secondary)' }}>
                {stage === 'DISBURSEMENT_PROCESSING' ? (
                  <span style={{ color: 'var(--success)' }}>✓</span>
                ) : (
                  <span style={{ color: 'var(--info)' }}>●</span>
                )}
                <span style={stage !== 'DISBURSEMENT_PROCESSING' ? { color: 'var(--text-primary)', fontWeight: 500 } : {}}>Offer accepted</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', color: 'var(--text-secondary)' }}>
                {stage === 'DISBURSEMENT_PROCESSING' ? (
                  <span style={{ color: 'var(--info)' }}>●</span>
                ) : (
                  <span style={{ color: 'var(--border)' }}>○</span>
                )}
                <span style={stage === 'DISBURSEMENT_PROCESSING' ? { color: 'var(--text-primary)', fontWeight: 500 } : {}}>Disbursement processing</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-secondary)' }}>
                <span style={{ color: 'var(--border)' }}>○</span> Money received
              </div>
            </div>

            {stage === 'OFFER_AVAILABLE' && (
              <button className="btn btn-primary" style={{ marginTop: '2rem', padding: '0.75rem 2rem', fontSize: '1.1rem' }} onClick={() => navigate('/loans')}>
                Review Offer
              </button>
            )}
          </div>
        );
      }

      case 'ACTIVE_LOAN': {
        const loan = journeyData.loans.find(l => l.status === 'ACTIVE' || l.status === 'IN_ARREARS');
        return (
          <div className="card hero-card" style={{ marginBottom: '2rem', border: '2px solid var(--primary)' }}>
            <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>Active Loan</h2>
            
            <div style={{ width: '100%', maxWidth: '400px', margin: '2rem auto', background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Outstanding</span>
                <span style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--error)' }}>
                  ₹{journeyData.credit?.outstanding_exposure ? Number(journeyData.credit.outstanding_exposure).toLocaleString() : '...'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Next repayment</span>
                <span style={{ fontSize: '1.25rem', fontWeight: 600 }}>
                  ₹{(Number(journeyData.credit?.outstanding_exposure || 0) * 0.1).toLocaleString()}
                </span>
              </div>
            </div>

            <button className="btn btn-primary" onClick={() => navigate(`/loans/${loan?.id}`)} style={{ padding: '0.75rem 2rem', fontSize: '1.1rem' }}>
              Manage Loan
            </button>
          </div>
        );
      }

      default:
        return null;
    }
  };

  const renderRecentActivity = () => {
    // In a real app, this would be derived from a real API or events.
    // For now, we will construct a timeline based on the Journey Stage
    const activities = [];
    
    if (stage === 'CREDIT_AVAILABLE' || stage === 'LOAN_APPLICATION' || stage === 'LOAN_MATCHING' || stage === 'OFFER_AVAILABLE' || stage === 'DISBURSEMENT_PROCESSING' || stage === 'ACTIVE_LOAN') {
      activities.push({ id: 1, title: 'Credit approved', desc: `₹${Number(journeyData.credit?.approved_limit || 0).toLocaleString()}`, time: 'Recent' });
      activities.push({ id: 2, title: 'KYC verified', desc: 'Identity verified', time: 'Recent' });
    } else if (stage === 'KYC_UNDER_REVIEW') {
      activities.push({ id: 3, title: 'KYC submitted', desc: 'Documents under review', time: 'Today' });
    } else if (stage === 'NEEDS_KYC') {
      activities.push({ id: 4, title: 'Account created', desc: 'Welcome to Hevika', time: 'Today' });
    }

    if (stage === 'ACTIVE_LOAN') {
      activities.unshift({ id: 5, title: 'Loan disbursed', desc: 'Funds sent to bank', time: 'Recent' });
    }

    return (
      <div className="card" style={{ padding: '1.5rem' }}>
        <h3 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Recent Activity</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {activities.map(act => (
            <div key={act.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{act.title}</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{act.desc}</div>
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{act.time}</div>
            </div>
          ))}
          {activities.length === 0 && (
            <div style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '1rem' }}>No recent activity</div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="page-container" style={{ maxWidth: '800px', margin: '0 auto', paddingTop: '2rem' }}>
      {renderActivePhase()}
      
      <div className="grid-responsive" style={{ gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div style={{ gridColumn: 'span 1' }}>
          {renderJourneyTracker()}
        </div>
        <div style={{ gridColumn: 'span 1' }}>
          {renderRecentActivity()}
        </div>
      </div>
    </div>
  );
}
