import '../styles/dashboard.css';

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
    <div className="dashboard-card transactions-card">
      <div className="card-title">
        <span>Recent Transactions</span>
        <span>📋</span>
      </div>
      
      {transactions.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">💸</div>
          <h3>No transactions yet</h3>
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
