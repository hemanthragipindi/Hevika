import { Link } from 'react-router-dom';

interface AccountStatusProps {
  profileComplete: boolean;
  kycStatus: 'Verified' | 'Pending' | 'Not Submitted';
}

export const AccountStatusCard = ({ profileComplete, kycStatus }: AccountStatusProps) => {
  
  const getKycBadgeClass = (status: string) => {
    switch(status) {
      case 'Verified': return 'badge-success';
      case 'Pending': return 'badge-warning';
      case 'Not Submitted': return 'badge-error';
      default: return 'badge-error';
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">Account Status</span>
      </div>
      
      <div className="stack-v" style={{ marginBottom: '1.5rem', flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', backgroundColor: 'var(--bg-primary)', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontWeight: 500 }}>Profile</span>
          <span className={`status-badge ${profileComplete ? 'badge-success' : 'badge-error'}`}>
            {profileComplete ? 'Complete' : 'Incomplete'}
          </span>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', backgroundColor: 'var(--bg-primary)', borderRadius: '6px', border: '1px solid var(--border)' }}>
          <span style={{ fontWeight: 500 }}>KYC</span>
          <span className={`status-badge ${getKycBadgeClass(kycStatus)}`}>
            {kycStatus}
          </span>
        </div>
      </div>
      
      {(!profileComplete || kycStatus !== 'Verified') && (
        <Link to="/profile" className="btn btn-secondary btn-full-width">
          Complete Profile
        </Link>
      )}
    </div>
  );
};
