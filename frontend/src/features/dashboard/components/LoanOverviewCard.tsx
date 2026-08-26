import { Link } from 'react-router-dom';

interface LoanOverviewCardProps {
  status: string;
}

export const LoanOverviewCard = ({ status }: LoanOverviewCardProps) => {
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Loan Status</span>
        <span>📄</span>
      </div>
      
      <div className="stack-v" style={{ alignItems: 'center', justifyContent: 'center', flex: 1, textAlign: 'center', padding: '2rem 0' }}>
        <div style={{ fontSize: '2.5rem', color: 'var(--text-secondary)' }}>📝</div>
        <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>No Active Loan</div>
        <div style={{ color: 'var(--text-secondary)' }}>Get matched with the best lenders in minutes.</div>
        
        <Link to="/loan-application" className="btn btn-primary" style={{ marginTop: '1rem' }}>
          Apply for a Loan
        </Link>
      </div>
    </div>
  );
};
