import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAllUsers } from '../hooks/useAdminKyc';

export const AdminUsersList: React.FC = () => {
  const navigate = useNavigate();
  const { data: users, isLoading, error } = useAllUsers();

  if (isLoading) {
    return <div className="page-container" style={{ padding: '2rem' }}>Loading users...</div>;
  }

  if (error) {
    return <div className="page-container" style={{ padding: '2rem', color: 'var(--error)' }}>Error: {error}</div>;
  }

  return (
    <div className="page-container" style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', margin: 0 }}>All Users</h1>
      </div>

      <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
        <div className="table-responsive">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                <th style={{ padding: '1rem', fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>USER</th>
                <th style={{ padding: '1rem', fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>EMAIL</th>
                <th style={{ padding: '1rem', fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>REGISTERED</th>
                <th style={{ padding: '1rem', fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>KYC STATUS</th>
                <th style={{ padding: '1rem', fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>CREDIT A/C</th>
                <th style={{ padding: '1rem', fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {users?.map((user) => (
                <tr key={user.user_id} style={{ borderBottom: '1px solid var(--border)', transition: 'background-color 0.2s ease' }}>
                  <td style={{ padding: '1rem' }}>
                    <div style={{ fontWeight: 500 }}>{user.first_name || user.last_name ? `${user.first_name || ''} ${user.last_name || ''}`.trim() : 'Unknown'}</div>
                  </td>
                  <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {user.email}
                  </td>
                  <td style={{ padding: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {new Date(user.created_at).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '1rem' }}>
                    <span className={`pill ${
                      user.kyc_status === 'APPROVED' ? 'pill-success' : 
                      user.kyc_status === 'REJECTED' ? 'pill-error' : 
                      user.kyc_status === 'UNDER_REVIEW' ? 'pill-warning' : 
                      'pill-secondary'
                    }`}>
                      {user.kyc_status}
                    </span>
                  </td>
                  <td style={{ padding: '1rem' }}>
                    {user.has_credit ? (
                      <span style={{ color: 'var(--success)', fontWeight: 500 }}>Active</span>
                    ) : (
                      <span style={{ color: 'var(--text-tertiary)' }}>None</span>
                    )}
                  </td>
                  <td style={{ padding: '1rem' }}>
                    <button 
                      className="btn btn-secondary" 
                      style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                      onClick={() => navigate(`/admin/kyc/${user.user_id}`)}
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
              {users?.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
