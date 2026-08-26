import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { RepaymentScheduleResponse } from '../types';
import { loansService } from '../services';
import './RepaymentSchedulePage.css';

export const RepaymentSchedulePage: React.FC = () => {
  const { accountId } = useParams<{ accountId: string }>();
  const navigate = useNavigate();
  
  const [schedule, setSchedule] = useState<RepaymentScheduleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchSchedule = async () => {
      if (!accountId) return;
      try {
        const data = await loansService.getRepaymentSchedule(accountId);
        if (!mounted) return;
        setSchedule(data.sort((a, b) => a.installment_number - b.installment_number));
      } catch (err: any) {
        if (mounted) setError(err.message || 'Failed to load repayment schedule');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    
    fetchSchedule();
    return () => { mounted = false; };
  }, [accountId]);

  if (loading) {
    return (
      <div style={{ padding: '24px', color: '#f8fafc', textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto 16px', width: '32px', height: '32px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        Loading schedule...
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '24px', color: '#ef4444', textAlign: 'center' }}>
        <p>Error: {error}</p>
        <button 
          onClick={() => navigate(`/loans/${accountId}`)}
          style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', marginTop: '12px' }}
        >
          Back to Loan
        </button>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID': return { bg: 'rgba(34, 197, 94, 0.2)', text: '#4ade80' };
      case 'PENDING': return { bg: 'rgba(255, 255, 255, 0.1)', text: '#f8fafc' };
      case 'OVERDUE': return { bg: 'rgba(239, 68, 68, 0.2)', text: '#ef4444' };
      default: return { bg: 'rgba(255, 255, 255, 0.1)', text: '#94a3b8' };
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: '1000px' }}>
      <div className="section" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button 
          onClick={() => navigate(`/loans/${accountId}`)}
          className="btn btn-secondary"
          style={{ padding: '8px 12px' }}
        >
          ← Back
        </button>
        <h1 className="section-title" style={{ margin: 0 }}>Repayment Schedule</h1>
      </div>

      <div className="schedule-table-container">
        <table className="schedule-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Due Date</th>
              <th className="amount-col">Principal</th>
              <th className="amount-col">Interest</th>
              <th className="amount-col">Total EMI</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {schedule.map(installment => {
              const statusColors = getStatusColor(installment.status);
              return (
                <tr key={installment.id}>
                  <td>{installment.installment_number}</td>
                  <td>{new Date(installment.due_date).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  <td className="amount-col">₹{installment.principal_component.toLocaleString()}</td>
                  <td className="amount-col">₹{installment.interest_component.toLocaleString()}</td>
                  <td className="amount-col" style={{ fontWeight: 600 }}>₹{installment.total_due.toLocaleString()}</td>
                  <td>
                    <span className={`status-badge ${installment.status === 'PAID' ? 'badge-success' : installment.status === 'OVERDUE' ? 'badge-error' : 'badge-warning'}`}>
                      {installment.status}
                    </span>
                  </td>
                  <td>
                    {installment.status !== 'PAID' ? (
                      <button 
                        onClick={() => alert("Payment module coming soon")}
                        className="btn btn-primary"
                        style={{ padding: '4px 12px', minHeight: '32px' }}
                      >
                        Pay
                      </button>
                    ) : (
                      <span style={{ color: 'var(--success)', fontSize: '0.85rem' }}>Paid on {installment.paid_date ? new Date(installment.paid_date).toLocaleDateString() : ''}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="schedule-mobile-container stack-v">
        {schedule.map(installment => {
          return (
            <div key={installment.id} className="card">
              <div className="card-header">
                <span className="card-title">Instalment {installment.installment_number}</span>
                <span className={`status-badge ${installment.status === 'PAID' ? 'badge-success' : installment.status === 'OVERDUE' ? 'badge-error' : 'badge-warning'}`}>
                  {installment.status}
                </span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ color: 'var(--text-secondary)' }}>
                  Due: {new Date(installment.due_date).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  ₹{installment.total_due.toLocaleString()}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '0.85rem', padding: '12px 0' }}>
                <div>Principal: ₹{installment.principal_component.toLocaleString()}</div>
                <div>Interest: ₹{installment.interest_component.toLocaleString()}</div>
              </div>

              {installment.status !== 'PAID' && (
                <button 
                  onClick={() => alert("Payment module coming soon")}
                  className="btn btn-primary btn-full-width"
                  style={{ marginTop: '8px' }}
                >
                  Pay Now
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
