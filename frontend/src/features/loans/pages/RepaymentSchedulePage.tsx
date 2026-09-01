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

  const handlePayment = async (installment: RepaymentScheduleResponse) => {
    try {
      const order = await loansService.createEmiOrder(accountId!, installment.total_due);
      
      if ((window as any).Razorpay) {
        const options = {
          key: "rzp_test_mock", // To be replaced in live environment
          amount: order.amount * 100,
          currency: order.currency,
          name: "Hevika",
          description: `EMI ${installment.installment_number} Repayment`,
          order_id: order.provider_order_id,
          handler: function (response: any) {
             alert("Payment successful! Webhook will process the capture.");
             window.location.reload();
          }
        };
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      } else {
        // Fallback simulation for local dev without Razorpay script
        alert(`Payment of ₹${installment.total_due} initiated (Order: ${order.provider_order_id}). \n\nIn live mode, this opens the Razorpay checkout.`);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to initiate payment');
    }
  };

  if (loading) {
    return (
      <div className="page-container" style={{ textAlign: 'center', marginTop: '4rem' }}>
        <div className="spinner" style={{ margin: '0 auto 2rem auto', width: '48px', height: '48px', border: '4px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        <h2 style={{ fontSize: '1.5rem', color: 'var(--text-primary)' }}>Loading Schedule</h2>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container" style={{ textAlign: 'center', marginTop: '4rem' }}>
        <div className="card" style={{ padding: '3rem', display: 'inline-block' }}>
          <p style={{ color: 'var(--error)', fontWeight: 500, fontSize: '1.25rem', marginBottom: '1.5rem' }}>{error}</p>
          <button className="btn btn-primary" onClick={() => navigate(`/loans/${accountId}`)}>Back to Loan</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ maxWidth: '1000px', margin: '0 auto', paddingTop: '2rem' }}>
      <button 
        onClick={() => navigate(`/loans/${accountId}`)}
        style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 0, marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 500 }}
      >
        ← Back to Loan Details
      </button>
      
      <div style={{ marginBottom: '2.5rem' }}>
        <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '2.25rem', fontWeight: 800, letterSpacing: '-0.5px' }}>Repayment Schedule</h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
          Track your upcoming and past instalments.
        </p>
      </div>

      <div className="schedule-table-container card">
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
              return (
                <tr key={installment.id}>
                  <td style={{ color: 'var(--text-secondary)' }}>{installment.installment_number}</td>
                  <td style={{ fontWeight: 500 }}>{new Date(installment.due_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                  <td className="amount-col">₹{installment.principal_component.toLocaleString()}</td>
                  <td className="amount-col">₹{installment.interest_component.toLocaleString()}</td>
                  <td className="amount-col" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>₹{installment.total_due.toLocaleString()}</td>
                  <td>
                    <span className={`status-badge ${installment.status === 'PAID' ? 'badge-success' : installment.status === 'OVERDUE' ? 'badge-error' : 'badge-warning'}`}>
                      {installment.status}
                    </span>
                  </td>
                  <td>
                    {installment.status !== 'PAID' ? (
                      <button 
                        onClick={() => handlePayment(installment)}
                        className="btn btn-secondary"
                        style={{ padding: '0.4rem 1rem', fontSize: '0.9rem', color: 'var(--primary)', borderColor: 'var(--primary)', background: 'transparent' }}
                      >
                        Pay
                      </button>
                    ) : (
                      <span style={{ color: 'var(--success)', fontSize: '0.85rem', fontWeight: 500 }}>
                        Paid {installment.paid_date ? new Date(installment.paid_date).toLocaleDateString('en-IN') : ''}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="schedule-mobile-container">
        {schedule.map(installment => {
          return (
            <div key={installment.id} className="card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Instalment {installment.installment_number}</span>
                <span className={`status-badge ${installment.status === 'PAID' ? 'badge-success' : installment.status === 'OVERDUE' ? 'badge-error' : 'badge-warning'}`}>
                  {installment.status}
                </span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingBottom: '1rem', borderBottom: '1px solid var(--border)', marginBottom: '1rem' }}>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Due Date</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {new Date(installment.due_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.25rem' }}>Total EMI</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1 }}>
                    ₹{installment.total_due.toLocaleString()}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '1.5rem' }}>
                <div>Principal: <strong style={{ color: 'var(--text-primary)' }}>₹{installment.principal_component.toLocaleString()}</strong></div>
                <div>Interest: <strong style={{ color: 'var(--text-primary)' }}>₹{installment.interest_component.toLocaleString()}</strong></div>
              </div>

              {installment.status !== 'PAID' && (
                <button 
                  onClick={() => handlePayment(installment)}
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }}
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
