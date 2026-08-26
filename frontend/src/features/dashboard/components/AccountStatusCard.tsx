import { Link } from 'react-router-dom';
import '../styles/dashboard.css';

interface AccountStatusProps {
  profileComplete: boolean;
  kycStatus: 'Verified' | 'Pending' | 'Not Submitted';
}

export const AccountStatusCard = ({ profileComplete, kycStatus }: AccountStatusProps) => {
  
  const getKycBadgeClass = (status: string) => {
    switch(status) {
      case 'Verified': return 'badge-success';
      case 'Pending': return 'badge-pending';
      case 'Not Submitted': return 'badge-error';
      default: return 'badge-error';
    }
  };

  return (
    <div className="dashboard-card status-card">
      <div className="card-title">Account Status</div>
      
      <div className="status-list">
        <div className="status-item">
          <span className="status-label">Profile</span>
          <span className={`status-badge ${profileComplete ? 'badge-success' : 'badge-error'}`}>
            {profileComplete ? 'Complete' : 'Incomplete'}
          </span>
        </div>
        
        <div className="status-item">
          <span className="status-label">KYC</span>
          <span className={`status-badge ${getKycBadgeClass(kycStatus)}`}>
            {kycStatus}
          </span>
        </div>
      </div>
      
      {(!profileComplete || kycStatus !== 'Verified') && (
        <Link to="/profile" className="quick-action-btn" style={{ padding: '0.75rem' }}>
          Complete Profile
        </Link>
      )}
    </div>
  );
};
