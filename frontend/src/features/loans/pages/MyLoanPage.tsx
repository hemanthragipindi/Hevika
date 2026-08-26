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
        // Since we don't have getLoanById, we fetch all and find it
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
      <div style={{ padding: '24px', color: '#f8fafc', textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto 16px', width: '32px', height: '32px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        Loading loan details...
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error || !loan) {
    return (
      <div style={{ padding: '24px', color: '#ef4444', textAlign: 'center' }}>
        <p>Error: {error || 'Loan not found'}</p>
        <button 
          onClick={() => navigate('/dashboard')}
          style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', marginTop: '12px' }}
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ maxWidth: '800px' }}>
      <div className="section" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="section-title" style={{ margin: 0 }}>My Loan</h1>
        <div className={`status-badge ${loan.status === 'ACTIVE' ? 'badge-success' : 'badge-neutral'}`}>
          {loan.status}
        </div>
      </div>

      <div className="grid-responsive" style={{ marginBottom: '24px' }}>
        
        {/* Main Balance Card */}
        <div className="card grid-col-6" style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', border: '1px solid var(--border)' }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '8px' }}>Outstanding Balance</div>
          <div style={{ color: 'var(--text-primary)', fontSize: '3rem', fontWeight: 700, marginBottom: '24px', letterSpacing: '-1px' }}>
            ₹{loan.total_amount_due.toLocaleString()}
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', borderTop: '1px solid var(--border)', paddingTop: '24px' }}>
            <div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '4px' }}>Principal Outstanding</div>
              <div style={{ color: 'var(--text-primary)', fontSize: '1.25rem', fontWeight: 600 }}>₹{loan.outstanding_principal.toLocaleString()}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '4px' }}>Interest Outstanding</div>
              <div style={{ color: 'var(--text-primary)', fontSize: '1.25rem', fontWeight: 600 }}>₹{loan.outstanding_interest.toLocaleString()}</div>
            </div>
          </div>
        </div>

        {/* Next EMI Card */}
        <div className="card grid-col-6 stack-v" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--primary)' }}>
          <div style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '8px' }}>Next EMI</div>
          
          <div style={{ flex: 1 }}>
            <div style={{ color: 'var(--primary)', fontSize: '2.5rem', fontWeight: 700, marginBottom: '8px', letterSpacing: '-1px' }}>
              ₹{loan.outstanding_principal > 0 ? (loan.total_amount_due > 0 ? 'TBD' : '0') : '0'}
              {/* In a real app, EMI amount comes from schedule. We show TBD or 0 if paid. */}
            </div>
            <div style={{ color: 'var(--text-primary)', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Due:</span> 
              {loan.next_due_date ? new Date(loan.next_due_date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}
            </div>
          </div>

          <div className="stack-h stack-responsive" style={{ marginTop: '24px' }}>
            <button 
              onClick={() => alert("Payment module coming soon")}
              className="btn btn-primary btn-full-width"
            >
              Make Payment
            </button>
            <button 
              onClick={() => navigate(`/loans/${accountId}/schedule`)}
              className="btn btn-secondary btn-full-width"
              style={{ color: 'var(--primary)', borderColor: 'var(--primary)' }}
            >
              View Schedule
            </button>
          </div>
        </div>
      </div>

      {/* Loan Details List */}
      <h3 className="section-subtitle" style={{ color: 'var(--text-primary)', fontSize: '1.25rem', marginBottom: '16px' }}>Loan Details</h3>
      <div className="card" style={{ padding: '0 24px' }}>
        {[
          { label: 'Account Number', value: loan.account_number },
          { label: 'Original Amount', value: `₹${loan.principal_amount.toLocaleString()}` },
          { label: 'Total Interest', value: `₹${loan.total_interest_due.toLocaleString()}` }
        ].map((item, i, arr) => (
          <div key={i} style={{ 
            display: 'flex', justifyContent: 'space-between', padding: '16px 0', 
            borderBottom: i < arr.length - 1 ? '1px solid var(--border)' : 'none' 
          }}>
            <div style={{ color: 'var(--text-secondary)' }}>{item.label}</div>
            <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{item.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
