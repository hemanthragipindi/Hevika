import React from 'react';
import { Card, CardContent } from '../../../components/ui/Card';
import { CheckCircle2, Clock, Landmark, Loader2 } from 'lucide-react';
import { Withdrawal } from '@hevika/shared';

interface Props {
  withdrawal: Withdrawal;
}

export const WithdrawalStatusTracker: React.FC<Props> = ({ withdrawal }) => {
  const steps = [
    { id: 'requested', label: 'Requested', status: 'completed' },
    { 
      id: 'processing', 
      label: 'Processing', 
      status: withdrawal.status === 'PROCESSING' || withdrawal.status === 'PROCESSED' ? 'completed' : 'current' 
    },
    { 
      id: 'transferred', 
      label: 'Transferred', 
      status: withdrawal.status === 'PROCESSED' ? 'completed' : (withdrawal.status === 'PROCESSING' ? 'current' : 'pending')
    },
  ];

  return (
    <Card style={{ marginBottom: '2rem', border: '1px solid var(--border)' }}>
      <CardContent style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.25rem 0' }}>
              Withdrawal Tracker
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: 0 }}>
              Tracking transfer of ₹{Number(withdrawal.amount).toLocaleString()}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(0, 102, 255, 0.05)', color: 'var(--primary)', padding: '0.5rem 0.75rem', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 500 }}>
            <Loader2 size={14} className="spin" style={{ animation: 'spin 2s linear infinite' }} />
            In Progress
          </div>
        </div>

        <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }}>
          {/* Connecting Line */}
          <div style={{ position: 'absolute', top: '16px', left: '10%', right: '10%', height: '2px', background: 'var(--bg-hover)', zIndex: 0 }} />
          <div style={{ position: 'absolute', top: '16px', left: '10%', width: withdrawal.status === 'PROCESSING' ? '40%' : (withdrawal.status === 'PROCESSED' ? '80%' : '0%'), height: '2px', background: 'var(--primary)', zIndex: 0, transition: 'width 0.5s ease' }} />

          {/* Steps */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 1, gap: '0.5rem', flex: 1 }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={18} />
            </div>
            <div style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-primary)' }}>Requested</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 1, gap: '0.5rem', flex: 1 }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: steps[1].status === 'completed' ? 'var(--primary)' : (steps[1].status === 'current' ? 'var(--bg-primary)' : 'var(--bg-hover)'), border: steps[1].status === 'current' ? '2px solid var(--primary)' : 'none', color: steps[1].status === 'completed' ? 'white' : (steps[1].status === 'current' ? 'var(--primary)' : 'var(--text-secondary)'), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {steps[1].status === 'completed' ? <CheckCircle2 size={18} /> : <Clock size={16} />}
            </div>
            <div style={{ fontSize: '0.8rem', fontWeight: steps[1].status === 'pending' ? 400 : 500, color: steps[1].status === 'pending' ? 'var(--text-secondary)' : 'var(--text-primary)' }}>Processing</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 1, gap: '0.5rem', flex: 1 }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: steps[2].status === 'completed' ? 'var(--primary)' : (steps[2].status === 'current' ? 'var(--bg-primary)' : 'var(--bg-hover)'), border: steps[2].status === 'current' ? '2px solid var(--primary)' : 'none', color: steps[2].status === 'completed' ? 'white' : (steps[2].status === 'current' ? 'var(--primary)' : 'var(--text-secondary)'), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Landmark size={16} />
            </div>
            <div style={{ fontSize: '0.8rem', fontWeight: steps[2].status === 'pending' ? 400 : 500, color: steps[2].status === 'pending' ? 'var(--text-secondary)' : 'var(--text-primary)' }}>Transferred</div>
          </div>
        </div>
        <style>{`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>
      </CardContent>
    </Card>
  );
};
