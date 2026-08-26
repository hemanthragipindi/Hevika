import { Link } from 'react-router-dom';
import '../styles/dashboard.css';

export const QuickActions = () => {
  return (
    <div className="dashboard-card quick-actions-card">
      <div className="card-title">Quick Actions</div>
      
      <div className="quick-actions-grid">
        <Link to="/loan-application" className="quick-action-btn">
          <span className="quick-action-icon">📝</span>
          <span className="quick-action-label">Apply for Loan</span>
        </Link>
        <Link to="/wallet/add-money" className="quick-action-btn">
          <span className="quick-action-icon">➕</span>
          <span className="quick-action-label">Add Money</span>
        </Link>
        <Link to="/wallet/withdraw" className="quick-action-btn">
          <span className="quick-action-icon">🏧</span>
          <span className="quick-action-label">Withdraw</span>
        </Link>
        <Link to="/wallet/transactions" className="quick-action-btn">
          <span className="quick-action-icon">📊</span>
          <span className="quick-action-label">Transactions</span>
        </Link>
      </div>
    </div>
  );
};
