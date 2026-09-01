import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LoanAccountResponse } from '../types';
import { loansService } from '../services';

export const MyLoanPage: React.FC = () => {
  const { accountId } = useParams<{ accountId: string }>();
  const navigate = useNavigate();
  
  const [loan, setLoan] = useState<LoanAccountResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchLoan = async () => {
      try {
        const loans = await loansService.getMyLoans();
        if (!mounted) return;
        
        const currentLoan = loans.find(l => l.id === accountId);
        if (!currentLoan) {
          setError('Loan account not found.');
        } else {
          setLoan(currentLoan);
        }
      } catch (err: any) {
        if (mounted) setError(err.message || 'Failed to load loan account');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    
    fetchLoan();
    return () => { mounted = false; };
  }, [accountId]);

  if (loading) {
    return (
      <div className="page-container" style={{ textAlign: 'center', marginTop: '4rem' }}>
        <div className="spinner" style={{ margin: '0 auto 2rem auto', width: '48px', height: '48px', border: '4px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        <h2 style={{ fontSize: '1.5rem', color: 'var(--text-primary)' }}>Loading Loan Details</h2>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error || !loan) {
    return (
      <div className="page-container" style={{ textAlign: 'center', marginTop: '4rem' }}>
        <div className="card" style={{ padding: '3rem', display: 'inline-block' }}>
          <p style={{ color: 'var(--error)', fontWeight: 500, fontSize: '1.25rem', marginBottom: '1.5rem' }}>{error || 'Loan not found'}</p>
          <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ maxWidth: '900px', margin: '0 auto', paddingTop: '2rem' }}>
      <button 
        onClick={() => navigate('/dashboard')}
        style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 0, marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 500 }}
      >
        ← Back to Dashboard
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '2.25rem', fontWeight: 800, letterSpacing: '-0.5px' }}>My Active Loan</h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
            Account #{loan.account_number}
          </p>
        </div>
        <div style={{ 
          background: 'rgba(34, 197, 94, 0.1)', 
          color: 'var(--success)', 
          padding: '0.5rem 1rem', 
          borderRadius: '9999px',
          fontWeight: 700,
          border: '1px solid rgba(34, 197, 94, 0.2)',
          letterSpacing: '0.05em'
        }}>
          {loan.status}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        
        {/* Main Balance Card */}
        <div className="card" style={{ 
          background: 'linear-gradient(135deg, rgba(59,130,246,0.1) 0%, rgba(59,130,246,0.02) 100%)', 
          border: '1px solid rgba(59,130,246,0.2)',
          padding: '2.5rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center'
        }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', fontWeight: 500, marginBottom: '0.5rem' }}>Outstanding Balance</div>
          <div style={{ color: 'var(--primary)', fontSize: '3.5rem', fontWeight: 800, marginBottom: '2rem', letterSpacing: '-1px', lineHeight: 1 }}>
            ₹{loan.total_amount_due.toLocaleString()}
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', borderTop: '1px solid rgba(59,130,246,0.2)', paddingTop: '1.5rem' }}>
            <div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Principal</div>
              <div style={{ color: 'var(--text-primary)', fontSize: '1.5rem', fontWeight: 700 }}>₹{loan.outstanding_principal.toLocaleString()}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>Interest</div>
              <div style={{ color: 'var(--text-primary)', fontSize: '1.5rem', fontWeight: 700 }}>₹{loan.outstanding_interest.toLocaleString()}</div>
            </div>
          </div>
        </div>

        {/* Next EMI Card */}
        <div className="card" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column' }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', fontWeight: 500, marginBottom: '0.5rem' }}>Next EMI Due</div>
          
          <div style={{ flex: 1, marginBottom: '2rem' }}>
            <div style={{ color: 'var(--text-primary)', fontSize: '3rem', fontWeight: 800, marginBottom: '1rem', letterSpacing: '-1px', lineHeight: 1 }}>
              ₹{loan.outstanding_principal > 0 ? (loan.total_amount_due > 0 ? 'TBD' : '0') : '0'}
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-secondary)', padding: '0.5rem 1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Due Date:</span> 
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                {loan.next_due_date ? new Date(loan.next_due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button 
              onClick={() => navigate(`/loans/${accountId}/schedule`)}
              className="btn btn-secondary"
              style={{ flex: 1, padding: '1rem' }}
            >
              View Schedule
            </button>
            <button 
              onClick={() => alert("Payment module coming soon")}
              className="btn btn-primary"
              style={{ flex: 1.5, padding: '1rem', background: 'var(--primary)' }}
            >
              Make Payment
            </button>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: '2rem' }}>
        <h3 style={{ color: 'var(--text-primary)', fontSize: '1.25rem', margin: '0 0 1.5rem 0', fontWeight: 700 }}>Loan Details</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {[
            { label: 'Original Principal Amount', value: `₹${loan.principal_amount.toLocaleString()}` },
            { label: 'Total Interest Due', value: `₹${loan.total_interest_due.toLocaleString()}` },
            { label: 'Disbursed On', value: (loan as any).created_at ? new Date((loan as any).created_at).toLocaleDateString('en-IN') : 'N/A' }
          ].map((item, i, arr) => (
            <div key={i} style={{ 
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '1rem', background: 'var(--bg-secondary)', borderRadius: '8px',
              border: '1px solid var(--border)'
            }}>
              <div style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>{item.label}</div>
              <div style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '1.1rem' }}>{item.value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
