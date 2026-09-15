import { Link } from 'react-router-dom';
import { WalletCards } from 'lucide-react';

interface WalletCardProps {
  balance: number;
}

export const WalletCard = ({ balance }: WalletCardProps) => {
  const formattedBalance = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(balance);

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Wallet</span>
        <WalletCards size={18} aria-hidden="true" />
      </div>
      
      <div className="wallet-balance-container" style={{ margin: '1rem 0 1.5rem' }}>
        <div className="wallet-label" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Available Balance</div>
        <div className="wallet-balance" style={{ fontSize: '2.5rem', fontWeight: 700 }}>{formattedBalance}</div>
      </div>
      
      <div className="stack-h stack-responsive" style={{ marginTop: 'auto' }}>
        <Link to="/wallet/add-money" className="btn btn-primary btn-full-width">
          + Add Money
        </Link>
        <Link to="/wallet/withdraw" className="btn btn-secondary btn-full-width">
          ↗ Withdraw
        </Link>
      </div>
    </div>
  );
};
