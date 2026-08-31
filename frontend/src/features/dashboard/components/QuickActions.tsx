import { Link } from 'react-router-dom';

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
            <span style={{ fontSize: '1.5rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>🔒</span>
            <span style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>Apply for Loan (KYC Pending)</span>
          </div>
        ) : (
          <Link to="/loan-application" className="card card-interactive" style={{ alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textDecoration: 'none', display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '1.5rem', color: 'var(--accent-primary)', marginBottom: '0.5rem' }}>📝</span>
            <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Apply for Loan</span>
          </Link>
        )}
        <Link to="/wallet/add-money" className="card card-interactive" style={{ alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textDecoration: 'none', display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '1.5rem', color: 'var(--accent-primary)', marginBottom: '0.5rem' }}>➕</span>
          <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Add Money</span>
        </Link>
        <Link to="/wallet/withdraw" className="card card-interactive" style={{ alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textDecoration: 'none', display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '1.5rem', color: 'var(--accent-primary)', marginBottom: '0.5rem' }}>🏧</span>
          <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Withdraw</span>
        </Link>
        <Link to="/wallet/transactions" className="card card-interactive" style={{ alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textDecoration: 'none', display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '1.5rem', color: 'var(--accent-primary)', marginBottom: '0.5rem' }}>📊</span>
          <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Transactions</span>
        </Link>
      </div>
    </div>
  );
};
