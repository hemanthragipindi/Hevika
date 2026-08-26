import { Link } from 'react-router-dom';
import '../styles/dashboard.css';

interface LoanOverviewCardProps {
  status: string;
}

export const LoanOverviewCard = ({ status }: LoanOverviewCardProps) => {
  return (
    <div className="dashboard-card loan-card">
      <div className="card-title">
        <span>Loan Status</span>
        <span>📄</span>
      </div>
      
      <div className="loan-status-container">
        <div className="loan-status-icon">📝</div>
        <div className="loan-status-text">No Active Loan</div>
        <div className="loan-status-sub">Get matched with the best lenders in minutes.</div>
        
        <Link to="/loan-application" className="quick-action-btn" style={{ padding: '0.75rem 2rem', backgroundColor: 'var(--accent-primary)', color: 'white', borderColor: 'var(--accent-primary)' }}>
          Apply for a Loan
        </Link>
      </div>
    </div>
  );
};
