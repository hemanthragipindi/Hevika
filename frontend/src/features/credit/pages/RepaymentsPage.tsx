import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../../services/api';
import { formatCurrency } from '../../../utils/formatters';
import { RotateCcw, ArrowLeft, CheckCircle, Clock, AlertCircle } from 'lucide-react';

interface Repayment {
  id: string;
  withdrawal_id: string;
  total_due: string;
  remaining_amount: string;
  due_date: string;
  status: string;
}

const statusConfig: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  PAID:    { label: 'Paid',     color: 'var(--success)', bg: 'rgba(34,197,94,0.12)',   icon: <CheckCircle size={14}/> },
  PARTIAL: { label: 'Partial',  color: '#ca8a04',        bg: 'rgba(234,179,8,0.12)',   icon: <Clock size={14}/> },
  PENDING: { label: 'Pending',  color: 'var(--primary)', bg: 'rgba(59,130,246,0.12)',  icon: <Clock size={14}/> },
  OVERDUE: { label: 'Overdue',  color: 'var(--error)',   bg: 'rgba(239,68,68,0.12)',   icon: <AlertCircle size={14}/> },
};

export const RepaymentsPage: React.FC = () => {
  const navigate = useNavigate();

  const { data: repayments = [], isLoading, error } = useQuery<Repayment[]>({
    queryKey: ['repayments'],
    queryFn: async () => {
      const { data } = await api.get('/credit/repayments');
      return data;
    },
  });

  const pending = repayments.filter(r => r.status !== 'PAID');
  const paid    = repayments.filter(r => r.status === 'PAID');
  const totalOutstanding = pending.reduce((sum, r) => sum + Number(r.remaining_amount), 0);

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <button
          onClick={() => navigate('/credit')}
          style={{
            background: 'none', border: 'none', boxShadow: 'none',
            cursor: 'pointer', padding: '4px', color: 'var(--text-secondary)',
            display: 'flex', alignItems: 'center', borderRadius: '6px',
            transition: 'color 0.15s'
          }}
          onMouseOver={e => (e.currentTarget.style.color = 'var(--text-primary)')}
          onMouseOut={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
        >
          <ArrowLeft size={22} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>Repayments</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.875rem' }}>Manage your upcoming and past payments</p>
        </div>
      </div>

      {isLoading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
          <div className="spinner" style={{ width: '32px', height: '32px', border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%' }} />
        </div>
      )}

      {error && (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--error)' }}>
          <AlertCircle size={32} style={{ margin: '0 auto 1rem' }} />
          <p>Failed to load repayments. Please try again.</p>
        </div>
      )}

      {!isLoading && !error && (
        <>
          {/* Summary Card */}
          {pending.length > 0 && (
            <div className="card" style={{ background: 'var(--bg-secondary)', boxShadow: 'var(--shadow-inset)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '0 0 4px' }}>Total Outstanding</p>
                  <p style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                    {formatCurrency(totalOutstanding)}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div style={{ textAlign: 'center', padding: '0.75rem 1.25rem', background: 'var(--bg-primary)', borderRadius: '10px', boxShadow: 'var(--shadow-outset)' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--error)' }}>{pending.length}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Due</div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '0.75rem 1.25rem', background: 'var(--bg-primary)', borderRadius: '10px', boxShadow: 'var(--shadow-outset)' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--success)' }}>{paid.length}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Paid</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {repayments.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
              <RotateCcw size={40} style={{ margin: '0 auto 1rem', color: 'var(--text-secondary)', opacity: 0.4 }} />
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>No repayments found.</p>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.5rem 0 0' }}>
                Repayments appear after you withdraw from your credit limit.
              </p>
            </div>
          ) : (
            <div className="card stack-v" style={{ gap: '0.75rem' }}>
              <h2 className="section-subtitle" style={{ marginBottom: '0.5rem' }}>All Repayments</h2>
              {repayments.map(r => {
                const cfg = statusConfig[r.status] || statusConfig.PENDING;
                const isOverdue = r.status !== 'PAID' && new Date(r.due_date) < new Date();
                return (
                  <div
                    key={r.id}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      gap: '1rem', padding: '1rem', background: 'var(--bg-secondary)',
                      borderRadius: '12px', boxShadow: 'var(--shadow-outset)',
                      flexWrap: 'wrap', cursor: r.status !== 'PAID' ? 'pointer' : 'default',
                      borderLeft: isOverdue ? '3px solid var(--error)' : '3px solid transparent',
                    }}
                    onClick={() => r.status !== 'PAID' && navigate(`/credit/repayments/${r.id}`)}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text-primary)' }}>
                          {formatCurrency(Number(r.total_due))}
                        </span>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: '4px',
                          background: cfg.bg, color: cfg.color,
                          fontSize: '0.72rem', fontWeight: 600, padding: '2px 8px',
                          borderRadius: '999px'
                        }}>
                          {cfg.icon} {isOverdue ? 'Overdue' : cfg.label}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        Due: {new Date(r.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        {r.status !== 'PAID' && (
                          <span style={{ marginLeft: '0.75rem', color: 'var(--error)', fontWeight: 500 }}>
                            Remaining: {formatCurrency(Number(r.remaining_amount))}
                          </span>
                        )}
                      </div>
                    </div>
                    {r.status !== 'PAID' && (
                      <button
                        className="btn btn-primary"
                        style={{ padding: '0.5rem 1.25rem', fontSize: '0.875rem', flexShrink: 0 }}
                        onClick={e => { e.stopPropagation(); navigate(`/credit/repayments/${r.id}`); }}
                      >
                        Pay Now
                      </button>
                    )}
                    {r.status === 'PAID' && (
                      <span style={{ color: 'var(--success)', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <CheckCircle size={16} /> Paid
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default RepaymentsPage;
