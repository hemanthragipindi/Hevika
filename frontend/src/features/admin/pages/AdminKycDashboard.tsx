import React from 'react';
import { useNavigate } from 'react-router-dom';
import { usePendingApplications } from '../hooks/useAdminKyc';
import { PartyPopper } from 'lucide-react';

export const AdminKycDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { data: applications, isLoading, error } = usePendingApplications();

  if (isLoading) {
    return <div className="page-container"><p>Loading applications...</p></div>;
  }

  if (error) {
    return <div className="page-container"><p style={{ color: 'var(--error)' }}>{error}</p></div>;
  }

  return (
    <div className="page-container">
      <div className="section stack-v" style={{ gap: '0.5rem' }}>
        <h1 className="section-title" style={{ margin: 0 }}>KYC Review Dashboard</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Review and approve pending KYC applications.</p>
      </div>

      <div className="card">
        {applications && applications.length > 0 ? (
          <div className="table-responsive">
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '1rem 0' }}>Name</th>
                  <th style={{ padding: '1rem 0' }}>Email</th>
                  <th style={{ padding: '1rem 0' }}>Submitted At</th>
                  <th style={{ padding: '1rem 0' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.user_id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '1rem 0', fontWeight: 500 }}>
                      {app.first_name} {app.last_name}
                    </td>
                    <td style={{ padding: '1rem 0', color: 'var(--text-secondary)' }}>{app.email}</td>
                    <td style={{ padding: '1rem 0', color: 'var(--text-secondary)' }}>
                      {new Date(app.submitted_at).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '1rem 0' }}>
                      <button 
                        className="btn btn-primary"
                        style={{ padding: '0.5rem 1rem', fontSize: '0.875rem' }}
                        onClick={() => navigate(`/admin/kyc/${app.user_id}`)}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            <PartyPopper size={32} aria-hidden="true" />
            <p>No pending applications to review.</p>
          </div>
        )}
      </div>
    </div>
  );
};
