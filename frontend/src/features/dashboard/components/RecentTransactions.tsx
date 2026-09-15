import { ArrowDownCircle, ClipboardList } from 'lucide-react';
interface Transaction {
  id: string;
  type: string;
  amount: number;
  status: string;
  created_at: string;
  description: string;
}

interface RecentTransactionsProps {
  transactions: Transaction[];
}

export const RecentTransactions = ({ transactions }: RecentTransactionsProps) => {
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Recent Transactions</span>
        <ClipboardList size={18} aria-hidden="true" />
      </div>
      
      {transactions.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '3rem 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <ArrowDownCircle size={40} style={{ marginBottom: '1rem', opacity: 0.5 }} aria-hidden="true" />
          <h3 style={{ color: 'var(--text-primary)', marginBottom: '0.5rem' }}>No transactions yet</h3>
          <p>Your recent account activity will appear here.</p>
        </div>
      ) : (
        <div>
          {/* Will render transactions here when data is available */}
        </div>
      )}
    </div>
  );
};
