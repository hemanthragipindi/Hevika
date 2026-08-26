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
    <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <h1 style={{ margin: 0, color: '#f8fafc', fontSize: '1.75rem', fontWeight: 600 }}>My Loan</h1>
        <div style={{ 
          background: loan.status === 'ACTIVE' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255, 255, 255, 0.1)', 
          color: loan.status === 'ACTIVE' ? '#4ade80' : '#f8fafc', 
          padding: '6px 12px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 600 
        }}>
          {loan.status}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', marginBottom: '24px' }}>
        
        {/* Main Balance Card */}
        <div style={{
          background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)',
          border: '1px solid rgba(255, 255, 255, 0.05)',
          borderRadius: '16px',
          padding: '32px',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.1)'
        }}>
          <div style={{ color: '#94a3b8', fontSize: '1rem', marginBottom: '8px' }}>Outstanding Balance</div>
          <div style={{ color: '#f8fafc', fontSize: '3rem', fontWeight: 700, marginBottom: '24px', letterSpacing: '-1px' }}>
            ₹{loan.total_amount_due.toLocaleString()}
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '24px' }}>
            <div>
              <div style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '4px' }}>Principal Outstanding</div>
              <div style={{ color: '#f8fafc', fontSize: '1.25rem', fontWeight: 600 }}>₹{loan.outstanding_principal.toLocaleString()}</div>
            </div>
            <div>
              <div style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '4px' }}>Interest Outstanding</div>
              <div style={{ color: '#f8fafc', fontSize: '1.25rem', fontWeight: 600 }}>₹{loan.outstanding_interest.toLocaleString()}</div>
            </div>
          </div>
        </div>

        {/* Next EMI Card */}
        <div style={{
          background: 'rgba(30, 41, 59, 0.7)',
          border: '1px solid rgba(59, 130, 246, 0.2)',
          borderRadius: '16px',
          padding: '32px',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{ color: '#94a3b8', fontSize: '1rem', marginBottom: '8px' }}>Next EMI</div>
          
          <div style={{ flex: 1 }}>
            <div style={{ color: '#3b82f6', fontSize: '2.5rem', fontWeight: 700, marginBottom: '8px', letterSpacing: '-1px' }}>
              ₹{loan.outstanding_principal > 0 ? (loan.total_amount_due > 0 ? 'TBD' : '0') : '0'}
              {/* In a real app, EMI amount comes from schedule. We show TBD or 0 if paid. */}
            </div>
            <div style={{ color: '#f8fafc', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: '#94a3b8' }}>Due:</span> 
              {loan.next_due_date ? new Date(loan.next_due_date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button 
              onClick={() => alert("Payment module coming soon")}
              style={{
                flex: 1, background: '#3b82f6', color: 'white', border: 'none', 
                padding: '12px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer'
              }}
            >
              Make Payment
            </button>
            <button 
              onClick={() => navigate(`/loans/${accountId}/schedule`)}
              style={{
                flex: 1, background: 'transparent', color: '#3b82f6', border: '1px solid #3b82f6', 
                padding: '12px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer'
              }}
            >
              View Schedule
            </button>
          </div>
        </div>
      </div>

      {/* Loan Details List */}
      <h3 style={{ color: '#f8fafc', fontSize: '1.25rem', marginBottom: '16px' }}>Loan Details</h3>
      <div style={{ background: 'rgba(30, 41, 59, 0.5)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)', padding: '0 24px' }}>
        {[
          { label: 'Account Number', value: loan.account_number },
          { label: 'Original Amount', value: `₹${loan.principal_amount.toLocaleString()}` },
          { label: 'Total Interest', value: `₹${loan.total_interest_due.toLocaleString()}` }
        ].map((item, i, arr) => (
          <div key={i} style={{ 
            display: 'flex', justifyContent: 'space-between', padding: '16px 0', 
            borderBottom: i < arr.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none' 
          }}>
            <div style={{ color: '#94a3b8' }}>{item.label}</div>
            <div style={{ color: '#f8fafc', fontWeight: 500 }}>{item.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
