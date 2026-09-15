import { Link } from 'react-router-dom';
import { ClipboardPen, FileText } from 'lucide-react';

interface LoanOverviewCardProps {
  status: string;
}

export const LoanOverviewCard = ({ status }: LoanOverviewCardProps) => {
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Loan Status</span>
        <FileText size={18} aria-hidden="true" />
      </div>
      
      <div className="stack-v" style={{ alignItems: 'center', justifyContent: 'center', flex: 1, textAlign: 'center', padding: '2rem 0' }}>
        <ClipboardPen size={40} color="var(--text-secondary)" aria-hidden="true" />
        <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>No Active Loan</div>
        <div style={{ color: 'var(--text-secondary)' }}>Get matched with the best lenders in minutes.</div>
        
        <Link to="/loan-application" className="btn btn-primary" style={{ marginTop: '1rem' }}>
          Apply for a Loan
        </Link>
      </div>
    </div>
  );
};
