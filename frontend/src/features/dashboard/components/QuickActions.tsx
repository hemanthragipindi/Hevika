import { Link } from 'react-router-dom';
import { BarChart3, ClipboardPen, Landmark, Lock, Plus } from 'lucide-react';

interface QuickActionsProps {
  kycStatus?: string;
}

export const QuickActions = ({ kycStatus }: QuickActionsProps) => {
  const isPending = kycStatus === 'PENDING';
  
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Quick Actions</span>
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        {isPending ? (
          <div className="card" style={{ alignItems: 'center', justifyContent: 'center', padding: '1.5rem', opacity: 0.6, cursor: 'not-allowed', display: 'flex', flexDirection: 'column' }}>
            <Lock size={24} color="var(--text-secondary)" aria-hidden="true" />
            <span style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>Apply for Loan (KYC Pending)</span>
          </div>
        ) : (
          <Link to="/loan-application" className="card card-interactive" style={{ alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textDecoration: 'none', display: 'flex', flexDirection: 'column' }}>
            <ClipboardPen size={24} color="var(--accent-primary)" aria-hidden="true" />
            <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Apply for Loan</span>
          </Link>
        )}
        <Link to="/wallet/add-money" className="card card-interactive" style={{ alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textDecoration: 'none', display: 'flex', flexDirection: 'column' }}>
          <Plus size={24} color="var(--accent-primary)" aria-hidden="true" />
          <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Add Money</span>
        </Link>
        <Link to="/wallet/withdraw" className="card card-interactive" style={{ alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textDecoration: 'none', display: 'flex', flexDirection: 'column' }}>
          <Landmark size={24} color="var(--accent-primary)" aria-hidden="true" />
          <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Withdraw</span>
        </Link>
        <Link to="/wallet/transactions" className="card card-interactive" style={{ alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textDecoration: 'none', display: 'flex', flexDirection: 'column' }}>
          <BarChart3 size={24} color="var(--accent-primary)" aria-hidden="true" />
          <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Transactions</span>
        </Link>
      </div>
    </div>
  );
};
