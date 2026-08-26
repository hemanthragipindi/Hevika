import { Link } from 'react-router-dom';
import '../styles/dashboard.css';

interface WalletCardProps {
  balance: number;
}

export const WalletCard = ({ balance }: WalletCardProps) => {
  const formattedBalance = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(balance);

  return (
    <div className="dashboard-card wallet-card">
      <div className="card-title">
        <span>Wallet</span>
        <span>💰</span>
      </div>
      
      <div className="wallet-balance-container">
        <div className="wallet-label">Available Balance</div>
        <div className="wallet-balance">{formattedBalance}</div>
      </div>
      
      <div className="wallet-actions">
        <Link to="/wallet/add-money" className="quick-action-btn" style={{ flex: 1, padding: '0.75rem' }}>
          + Add Money
        </Link>
        <Link to="/wallet/withdraw" className="quick-action-btn" style={{ flex: 1, padding: '0.75rem' }}>
          ↗ Withdraw
        </Link>
      </div>
    </div>
  );
};
