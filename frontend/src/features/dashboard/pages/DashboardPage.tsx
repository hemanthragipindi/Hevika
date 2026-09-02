import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../../store/authStore';
import { useBorrowerJourney } from '../../../hooks/api/useBorrowerJourney';
import { Card, CardContent } from '../../../components/ui/Card';
import { Progress } from '../../../components/ui/Progress';
import { CheckCircle2, Clock, AlertCircle, ChevronRight, Download, Activity, FileText, ArrowDownCircle, User } from 'lucide-react';
import { WithdrawalStatusTracker } from '../components/WithdrawalStatusTracker';
import { UpcomingRepaymentCard } from '../components/UpcomingRepaymentCard';

export default function DashboardPage() {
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

  const firstName = user?.email?.split('@')[0] || 'User';
  
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const renderActiveCreditCard = () => {
    const credit = journeyData.credit;
    if (!credit) return null;
    
    const limit = Number(credit.approved_limit);
    const used = Number(credit.outstanding_exposure);
    const available = Number(credit.available_credit);
    
    return (
      <Card style={{ marginBottom: '2rem', background: 'linear-gradient(135deg, var(--bg-card) 0%, rgba(0, 102, 255, 0.02) 100%)' }}>
        <CardContent style={{ padding: '2rem' }}>
          <div style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
            Available Credit
          </div>
          <div style={{ fontSize: '3rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '2rem', letterSpacing: '-0.02em' }}>
            ₹{available.toLocaleString()}
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.875rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>
              Used: <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>₹{used.toLocaleString()}</span>
            </span>
            <span style={{ color: 'var(--text-secondary)' }}>
              Limit: <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>₹{limit.toLocaleString()}</span>
            </span>
          </div>
          
          <Progress 
            value={used} 
            max={limit} 
            color="var(--primary)" 
            height="8px"
            style={{ marginBottom: '2rem' }}
          />

          <button 
            className="btn btn-primary" 
            onClick={() => navigate('/wallet/withdraw')}
            disabled={available <= 0}
            style={{ width: '100%', padding: '1rem', fontSize: '1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
          >
            <Download size={18} />
            {available > 0 ? 'Withdraw Money' : 'Credit Limit Reached'}
          </button>
        </CardContent>
      </Card>
    );
  };

  const renderWithdrawalStatus = () => {
    const pendingWithdrawal = journeyData.withdrawals?.find(w => w.status === 'PENDING' || w.status === 'PROCESSING');
    if (!pendingWithdrawal) return null;

    return <WithdrawalStatusTracker withdrawal={pendingWithdrawal} />;
  };

  const renderPreCreditActionCard = () => {
    switch (stage) {
      case 'NEEDS_KYC':
      case 'KYC_IN_PROGRESS':
        return (
          <Card style={{ marginBottom: '2rem' }}>
            <CardContent style={{ padding: '2rem' }}>
              <div style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
                Credit Limit
              </div>
              <div style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1.5rem', letterSpacing: '-0.02em' }}>
                Pending
              </div>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '0.95rem', lineHeight: 1.5 }}>
                Complete your profile and identity verification to unlock your credit limit. It only takes a few minutes.
              </p>
              <button 
                className="btn btn-primary" 
                onClick={() => navigate('/kyc')} 
                style={{ width: '100%', padding: '1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}
              >
                <FileText size={18} />
                {stage === 'NEEDS_KYC' ? 'Start Verification' : 'Continue Verification'}
              </button>
            </CardContent>
          </Card>
        );
      case 'KYC_UNDER_REVIEW':
        return (
          <Card style={{ marginBottom: '2rem' }}>
            <CardContent style={{ padding: '2rem' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(0, 102, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', marginBottom: '1.5rem' }}>
                <Clock size={24} />
              </div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>Reviewing Profile</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: 1.5 }}>
                Your documents have been submitted and are under review. We'll notify you once your credit limit is ready.
              </p>
              <button className="btn btn-outline" onClick={() => navigate('/kyc')} style={{ width: '100%' }}>
                View Status
              </button>
            </CardContent>
          </Card>
        );
      case 'KYC_REJECTED':
        return (
          <Card style={{ marginBottom: '2rem', border: '1px solid var(--error)' }}>
            <CardContent style={{ padding: '2rem' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--error)', marginBottom: '1.5rem' }}>
                <AlertCircle size={24} />
              </div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--error)' }}>Action Required</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: 1.5 }}>
                We couldn't verify your profile with the provided information. Please review and resubmit your documents.
              </p>
              <button className="btn btn-primary" onClick={() => navigate('/kyc')} style={{ width: '100%' }}>
                Update Documents
              </button>
            </CardContent>
          </Card>
        );
      case 'CREDIT_PENDING':
        return (
          <Card style={{ marginBottom: '2rem' }}>
            <CardContent style={{ padding: '2rem' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(34, 197, 94, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--success)', marginBottom: '1.5rem' }}>
                <CheckCircle2 size={24} />
              </div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>Verification Complete</h2>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Your profile has been verified. We are generating your credit limit and it will be available shortly.
              </p>
            </CardContent>
          </Card>
        );
      default:
        return null;
    }
  };

  const renderRecentActivity = () => {
    const activities: { id: string, title: string, desc: string, time: string, icon: any, color: string }[] = [];
    
    const pendingW = journeyData.withdrawals?.filter(w => w.status === 'PENDING' || w.status === 'PROCESSING') || [];
    pendingW.forEach((w, i) => {
      activities.push({ id: `pw-${i}`, title: 'Withdrawal Processing', desc: `₹${Number(w.amount).toLocaleString()}`, time: 'Now', icon: Clock, color: 'var(--warning)' });
    });

    const processedW = journeyData.withdrawals?.filter(w => w.status === 'PROCESSED') || [];
    processedW.slice(0, 3).forEach((w, i) => {
       const date = new Date(w.processed_at || w.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
       activities.push({ id: `w-${i}`, title: 'Withdrawn', desc: `₹${Number(w.amount).toLocaleString()}`, time: date, icon: ArrowDownCircle, color: 'var(--primary)' });
    });

    if (stage === 'CREDIT_AVAILABLE' || stage === 'WITHDRAWAL_PROCESSING') {
      if (activities.length < 5) {
        activities.push({ id: 'ca', title: 'Credit Approved', desc: `₹${Number(journeyData.credit?.approved_limit || 0).toLocaleString()}`, time: 'Recent', icon: CheckCircle2, color: 'var(--success)' });
      }
    }
    
    if (journeyData.profile?.kyc_status === 'APPROVED' && activities.length < 5) {
       activities.push({ id: 'kyc-app', title: 'Profile Verified', desc: 'Identity confirmed', time: 'Recent', icon: CheckCircle2, color: 'var(--success)' });
    }

    if (activities.length === 0) {
      activities.push({ id: 'acc', title: 'Account Created', desc: 'Welcome to Hevika', time: 'Today', icon: User, color: 'var(--primary)' });
    }

    return (
      <Card style={{ marginBottom: '2rem' }}>
        <CardContent style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, margin: 0 }}>Recent Activity</h3>
            <button 
              onClick={() => navigate('/wallet/transactions')}
              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '0.875rem', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
            >
              View All <ChevronRight size={16} />
            </button>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {activities.slice(0, 5).map((act, idx) => (
              <div 
                key={act.id} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '1rem',
                  padding: '1rem 0',
                  borderBottom: idx === activities.length - 1 ? 'none' : '1px solid var(--border)' 
                }}
              >
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: act.color }}>
                  <act.icon size={20} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: '0.95rem' }}>{act.title}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{act.desc}</div>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {act.time}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '1.5rem 1rem' }}>
      
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 0.5rem 0' }}>
          {getGreeting()}, {firstName} 👋
        </h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.95rem' }}>
          Here's your financial overview
        </p>
      </div>
      
      {(stage === 'CREDIT_AVAILABLE' || stage === 'WITHDRAWAL_PROCESSING') ? (
        <>
          {renderActiveCreditCard()}
          {stage === 'WITHDRAWAL_PROCESSING' && renderWithdrawalStatus()}
        </>
      ) : (
        renderPreCreditActionCard()
      )}

      {journeyData.withdrawals && (
        <UpcomingRepaymentCard withdrawals={journeyData.withdrawals} />
      )}

      {renderRecentActivity()}

    </div>
  );
}
