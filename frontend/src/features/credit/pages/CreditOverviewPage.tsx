import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useBorrowerJourney } from '../../../hooks/api/useBorrowerJourney';
import { useAuthStore } from '../../../store/authStore';
import { Card, CardContent } from '../../../components/ui/Card';
import { Progress } from '../../../components/ui/Progress';
import { Lock, Ban, CreditCard, ArrowDownCircle, List, RotateCcw } from 'lucide-react';

export const CreditOverviewPage: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { stage, journeyData, isLoading } = useBorrowerJourney();

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <div className="spinner" style={{ width: '32px', height: '32px', border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%' }} />
      </div>
    );
  }

  const credit = journeyData.credit;

  if (stage === 'NEEDS_KYC' || stage === 'KYC_UNDER_REVIEW' || stage === 'KYC_IN_PROGRESS' || stage === 'KYC_REJECTED') {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem 1rem' }}>
        <Card style={{ border: '1px solid var(--border)', textAlign: 'center' }}>
          <CardContent style={{ padding: '3rem' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(0, 102, 255, 0.05)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto' }}>
              <Lock size={32} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.75rem' }}>Credit Locked</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: 1.5 }}>
              Complete your verification process to unlock your credit limit. Once approved, your limit will appear here.
            </p>
            <button className="btn btn-primary" onClick={() => navigate('/kyc')} style={{ width: '100%', maxWidth: '300px' }}>
              Go to Verification
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!credit || credit.status !== 'ACTIVE') {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '2rem 1rem' }}>
        <Card style={{ border: '1px solid var(--border)', textAlign: 'center' }}>
          <CardContent style={{ padding: '3rem' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.05)', color: 'var(--error)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto' }}>
              <Ban size={32} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.75rem' }}>Credit Unavailable</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: 1.5 }}>
              Your credit account is currently {credit?.status?.toLowerCase() || 'unavailable'}. Please contact support for assistance.
            </p>
            <button className="btn btn-primary" onClick={() => navigate('/dashboard')} style={{ width: '100%', maxWidth: '300px' }}>
              Return to Home
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const approved = Number(credit.approved_limit);
  const used = Number(credit.outstanding_exposure);
  const available = Number(credit.available_credit);

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem 1rem' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 0.5rem 0' }}>
          Credit Overview
        </h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.95rem' }}>
          Manage your credit limit and view utilization
        </p>
      </div>

      <Card style={{ marginBottom: '2rem' }}>
        <CardContent style={{ padding: '2rem' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.875rem', fontWeight: 500 }}>
            <CreditCard size={18} /> Approved Limit
          </div>
          
          <div style={{ fontSize: '3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '2.5rem', letterSpacing: '-0.02em' }}>
            ₹{approved.toLocaleString()}
          </div>

          {/* Progress Bar Visualization */}
          <div style={{ marginBottom: '3rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.875rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Credit Utilization</span>
            </div>
            
            <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-hover)', borderRadius: '4px', overflow: 'hidden', display: 'flex' }}>
              <div style={{ width: `${(used / approved) * 100}%`, backgroundColor: 'var(--text-primary)', transition: 'width 0.5s ease' }} />
              <div style={{ width: `${(available / approved) * 100}%`, backgroundColor: 'var(--primary)', transition: 'width 0.5s ease' }} />
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.75rem', fontSize: '0.875rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--text-primary)' }} />
                <span style={{ color: 'var(--text-secondary)' }}>Used: <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>₹{used.toLocaleString()}</span></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--primary)' }} />
                <span style={{ color: 'var(--text-secondary)' }}>Available: <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>₹{available.toLocaleString()}</span></span>
              </div>
            </div>
          </div>

          <div className="grid-responsive" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
            <button 
              className="btn btn-outline" 
              style={{ padding: '1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }} 
              onClick={() => navigate('/wallet/transactions')}
            >
              <List size={18} /> View Activity
            </button>
            <button 
              className="btn btn-outline"
              style={{ padding: '1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
              onClick={() => navigate('/credit/repayments')}
            >
              <RotateCcw size={18} /> Repayments
            </button>
            <button 
              className="btn btn-primary" 
              disabled={available <= 0}
              style={{ padding: '1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }} 
              onClick={() => navigate('/wallet/withdraw')}
            >
              <ArrowDownCircle size={18} /> {available > 0 ? 'Withdraw' : 'Limit Reached'}
            </button>
          </div>
          
        </CardContent>
      </Card>
      
      <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-primary)' }}>Important Information</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.5 }}>
        <p style={{ margin: 0 }}>• Your credit limit is subject to periodic review and may be adjusted based on your usage and repayment history.</p>
        <p style={{ margin: 0 }}>• Withdrawals from your available credit will be transferred to your registered bank account.</p>
        <p style={{ margin: 0 }}>• Ensure timely repayments to maintain your credit score and unlock higher limits in the future.</p>
      </div>

    </div>
  );
};
