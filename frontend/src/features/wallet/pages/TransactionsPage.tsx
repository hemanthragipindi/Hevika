import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { creditApi } from '../../../services/creditApi';
import { Card, CardContent } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { ArrowDownRight, ArrowUpRight, Clock, Filter, ArrowLeft } from 'lucide-react';

interface UnifiedTransaction {
  id: string;
  title: string;
  amount: number;
  date: Date;
  status: string;
  isDebit: boolean;
  reference?: string;
  paymentScreenshotKey?: string;
  isWithdrawal?: boolean;
}

export const TransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<UnifiedTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'ALL' | 'WITHDRAWALS' | 'REPAYMENTS'>('ALL');
  const [selectedTx, setSelectedTx] = useState<UnifiedTransaction | null>(null);

  useEffect(() => {
    let mounted = true;
    
    const fetchAll = async () => {
      try {
        const [ledger, withdrawals] = await Promise.all([
          creditApi.getTransactions().catch(() => []),
          creditApi.getWithdrawals().catch(() => [])
        ]);
        
        if (!mounted) return;
        
        const unified: UnifiedTransaction[] = [];
        
        // Add Withdrawals (Both pending and processed)
        withdrawals.forEach((w: any) => {
          unified.push({
            id: w.id,
            title: 'Withdrawal to Bank',
            amount: w.amount,
            date: new Date(w.created_at),
            status: w.status,
            isDebit: false, // For credit account, a withdrawal is increasing exposure
            reference: w.provider_transaction_id || w.reference_id,
            paymentScreenshotKey: w.payment_screenshot_key,
            isWithdrawal: true
          });
        });
        
        // Add Repayments from ledger
        ledger.forEach((l: any) => {
          if (l.transaction_type === 'REPAYMENT') {
            unified.push({
              id: l.id,
              title: 'Credit Repayment',
              amount: l.amount,
              date: new Date(l.created_at),
              status: 'COMPLETED',
              isDebit: true, // Repayment decreases exposure
              reference: l.reference_id
            });
          }
        });
        
        unified.sort((a, b) => b.date.getTime() - a.date.getTime());
        setTransactions(unified);
        
      } catch (err) {
        if (mounted) setError('Failed to fetch transactions');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    
    fetchAll();
    
    return () => { mounted = false; };
  }, []);

  const filteredTransactions = transactions.filter(tx => {
    if (filter === 'ALL') return true;
    if (filter === 'WITHDRAWALS') return tx.title.includes('Withdrawal');
    if (filter === 'REPAYMENTS') return tx.title.includes('Repayment');
    return true;
  });

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <div className="spinner" style={{ width: '32px', height: '32px', border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%' }} />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: '600px', margin: '2rem auto', textAlign: 'center' }}>
        <Card style={{ border: '1px solid var(--error)', background: 'rgba(239, 68, 68, 0.05)' }}>
          <CardContent style={{ padding: '2rem' }}>
            <p style={{ color: 'var(--error)', margin: 0 }}>{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '1.5rem 1rem' }}>
      
      <button 
        onClick={() => navigate('/dashboard')} 
        style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginBottom: '1.5rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: 0, fontSize: '0.875rem' }}
      >
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 0.25rem 0' }}>Activity</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.95rem' }}>Your transaction history</p>
        </div>
        
        <div style={{ position: 'relative' }}>
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            style={{ 
              appearance: 'none',
              background: 'var(--bg-card)', 
              color: 'var(--text-primary)', 
              border: '1px solid var(--border)', 
              padding: '0.5rem 2.5rem 0.5rem 1rem', 
              borderRadius: 'var(--radius-full)', 
              outline: 'none',
              fontSize: '0.875rem',
              cursor: 'pointer'
            }}
          >
            <option value="ALL">All Types</option>
            <option value="WITHDRAWALS">Withdrawals</option>
            <option value="REPAYMENTS">Repayments</option>
          </select>
          <div style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-secondary)' }}>
            <Filter size={14} />
          </div>
        </div>
      </div>

      <Card>
        <CardContent style={{ padding: 0 }}>
          {filteredTransactions.length === 0 ? (
            <div style={{ padding: '4rem 2rem', textAlign: 'center' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--bg-hover)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                <Clock size={24} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 500, color: 'var(--text-primary)', margin: '0 0 0.5rem 0' }}>No transactions yet</h3>
              <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.875rem' }}>
                When you withdraw or repay, your activity will show up here.
              </p>
            </div>
          ) : (
            filteredTransactions.map((tx, idx) => (
              <div 
                key={tx.id} 
                onClick={() => setSelectedTx(tx)}
                style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  padding: '1.25rem 1.5rem',
                  borderBottom: idx < filteredTransactions.length - 1 ? '1px solid var(--border)' : 'none',
                  cursor: 'pointer'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ 
                    width: '40px', 
                    height: '40px', 
                    borderRadius: '50%', 
                    background: tx.isDebit ? 'rgba(34, 197, 94, 0.1)' : 'rgba(0, 102, 255, 0.1)', 
                    color: tx.isDebit ? 'var(--success)' : 'var(--primary)',
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center' 
                  }}>
                    {tx.isDebit ? <ArrowDownRight size={20} /> : <ArrowUpRight size={20} />}
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 500, fontSize: '0.95rem', marginBottom: '0.25rem' }}>
                      {tx.title}
                    </div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {tx.date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      {tx.reference && ` • Ref: ${tx.reference.slice(0, 8)}`}
                    </div>
                  </div>
                </div>
                
                <div style={{ textAlign: 'right' }}>
                  <div style={{ 
                    color: 'var(--text-primary)', 
                    fontWeight: 600, 
                    fontSize: '1rem',
                    marginBottom: '0.25rem'
                  }}>
                    {tx.isDebit ? '+' : '-'}₹{tx.amount.toLocaleString()}
                  </div>
                  
                  {tx.status === 'PROCESSED' || tx.status === 'COMPLETED' ? (
                    <Badge variant="success">Completed</Badge>
                  ) : tx.status === 'FAILED' ? (
                    <Badge variant="error">Failed</Badge>
                  ) : (
                    <Badge variant="warning">Processing</Badge>
                  )}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Transaction Details Modal */}
      <Modal isOpen={!!selectedTx} onClose={() => setSelectedTx(null)} title="Transaction Details">
        {selectedTx && (
          <div className="stack-v" style={{ gap: '1.5rem', padding: '1rem 0' }}>
            <div style={{ textAlign: 'center', padding: '1.5rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-lg)' }}>
              <div style={{ 
                width: '64px', height: '64px', borderRadius: '50%', margin: '0 auto 1rem auto',
                background: selectedTx.isDebit ? 'rgba(34, 197, 94, 0.1)' : 'rgba(0, 102, 255, 0.1)', 
                color: selectedTx.isDebit ? 'var(--success)' : 'var(--primary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center' 
              }}>
                {selectedTx.isDebit ? <ArrowDownRight size={32} /> : <ArrowUpRight size={32} />}
              </div>
              <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '1.5rem', color: 'var(--text-primary)' }}>
                {selectedTx.isDebit ? '+' : '-'}₹{selectedTx.amount.toLocaleString()}
              </h2>
              <div style={{ color: 'var(--text-secondary)' }}>{selectedTx.title}</div>
            </div>

            <div className="stack-v" style={{ gap: '1rem', background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: 'var(--radius-lg)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Status</span>
                <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
                  {selectedTx.status === 'PROCESSED' || selectedTx.status === 'COMPLETED' ? (
                    <Badge variant="success">Completed</Badge>
                  ) : selectedTx.status === 'FAILED' ? (
                    <Badge variant="error">Failed</Badge>
                  ) : (
                    <Badge variant="warning">Processing</Badge>
                  )}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Date & Time</span>
                <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
                  {selectedTx.date.toLocaleString(undefined, { 
                    year: 'numeric', month: 'short', day: 'numeric', 
                    hour: '2-digit', minute: '2-digit', second: '2-digit' 
                  })}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Transaction ID</span>
                <span style={{ fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: '0.9rem' }}>
                  {selectedTx.id}
                </span>
              </div>
              {selectedTx.reference && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Reference</span>
                  <span style={{ fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'monospace', fontSize: '0.9rem' }}>
                    {selectedTx.reference}
                  </span>
                </div>
              )}
            </div>
            
            {selectedTx.isWithdrawal && selectedTx.paymentScreenshotKey && (
              <button 
                className="btn btn-primary btn-full-width" 
                onClick={() => {
                  if (selectedTx.paymentScreenshotKey) {
                    window.open(`/api/v1/documents/${selectedTx.paymentScreenshotKey}/file`, '_blank');
                  }
                }}
                style={{ marginBottom: '1rem' }}
              >
                View Payment Slip
              </button>
            )}

            <button className="btn btn-secondary btn-full-width" onClick={() => setSelectedTx(null)}>
              Close
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
};
