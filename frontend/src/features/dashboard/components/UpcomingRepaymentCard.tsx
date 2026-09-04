import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../../../components/ui/Card';
import { Calendar, AlertCircle, ChevronRight, CreditCard } from 'lucide-react';
import { Withdrawal } from '@hevika/shared';
import { queryClient } from '../../../main';

interface Props {
  withdrawals?: Withdrawal[]; // Keep for backwards compatibility with Dashboard signature, but don't use
}

export const UpcomingRepaymentCard: React.FC<Props> = () => {
  const navigate = useNavigate();
  
  const { data: repayments } = useQuery<any[]>({
    queryKey: ['repayments'],
    queryClient,
    queryFn: async () => {
      const response = await fetch('/api/v1/credit/repayments', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) return [];
      return response.json();
    },
  });

  if (!repayments || repayments.length === 0) {
    return null; 
  }

  const activeRepayments = repayments.filter(r => r.status !== 'PAID');
  
  if (activeRepayments.length === 0) {
    return null;
  }

  // Sort by closest due date
  activeRepayments.sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime());
  const nextRepayment = activeRepayments[0];
  
  const dueDate = new Date(nextRepayment.due_date);
  const today = new Date();
  const diffTime = Math.abs(dueDate.getTime() - today.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  const isOverdue = dueDate < today;
  const isDueSoon = !isOverdue && diffDays <= 7;

  let statusColor = 'var(--primary)';
  let statusBg = 'rgba(0, 102, 255, 0.05)';
  let iconColor = 'var(--primary)';
  
  if (isOverdue) {
    statusColor = 'var(--error)';
    statusBg = 'rgba(239, 68, 68, 0.05)';
    iconColor = 'var(--error)';
  } else if (isDueSoon) {
    statusColor = 'var(--warning)';
    statusBg = 'rgba(245, 158, 11, 0.05)';
    iconColor = 'var(--warning)';
  }

  return (
    <Card style={{ marginBottom: '2rem', border: `1px solid ${isOverdue ? 'rgba(239, 68, 68, 0.3)' : (isDueSoon ? 'rgba(245, 158, 11, 0.3)' : 'var(--border)')}` }}>
      <CardContent style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: statusBg, color: iconColor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Calendar size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.25rem 0' }}>
                Upcoming Repayment
              </h3>
              <p style={{ color: isOverdue ? 'var(--error)' : 'var(--text-secondary)', fontSize: '0.85rem', margin: 0, fontWeight: isOverdue ? 500 : 400 }}>
                {isOverdue 
                  ? `Overdue by ${diffDays} days` 
                  : `Due in ${diffDays} days`}
              </p>
            </div>
          </div>
          {isOverdue && <AlertCircle size={20} color="var(--error)" />}
        </div>

        <div style={{ background: 'var(--bg-hover)', padding: '1.25rem', borderRadius: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Amount Due</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
                ₹{Number(nextRepayment.remaining_amount).toLocaleString()}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.25rem' }}>Due Date</div>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                {dueDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
              </div>
            </div>
          </div>
        </div>

        <button 
          className="btn btn-primary" 
          onClick={() => navigate(`/credit/repayments/${nextRepayment.id}`)}
          style={{ width: '100%', padding: '0.875rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.5rem' }}
        >
          <CreditCard size={18} />
          Pay Now
        </button>
      </CardContent>
    </Card>
  );
};

