import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LenderMatchResponse } from '../types';
import { PublicLender } from '../../lenders/types';
import { lenderMatchingService } from '../services';
import { lendersService } from '../../lenders/services';
import { LenderMatchCard } from '../components/LenderMatchCard';
import { loanApplicationService } from '../../../services/loanApplications';

export const LenderMatchesPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [matches, setMatches] = useState<LenderMatchResponse[]>([]);
  const [lenders, setLenders] = useState<PublicLender[]>([]);
  const [appStatus, setAppStatus] = useState<string>('');
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [matchesData, lendersData, appData] = await Promise.all([
        lenderMatchingService.getLenderMatches(id),
        lendersService.getPublicLenders(),
        loanApplicationService.getApplication(id)
      ]);
      setMatches(matchesData);
      setLenders(lendersData);
      setAppStatus(appData.status);
    } catch (err: any) {
      setError(err.message || 'Failed to load matches');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div style={{ padding: '24px', color: '#f8fafc', textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto 16px', width: '32px', height: '32px', border: '3px solid rgba(255,255,255,0.1)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        Finding lender matches...
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '24px', color: '#ef4444', textAlign: 'center' }}>
        <p>Error: {error}</p>
        <button 
          onClick={() => navigate(`/loan-applications/${id}`)}
          style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', marginTop: '12px' }}
        >
          Back to Details
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
      <button 
        onClick={() => navigate(`/loan-applications/${id}`)}
        style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}
      >
        ← Back to Application
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ margin: '0 0 8px 0', color: '#f8fafc', fontSize: '1.75rem', fontWeight: 600 }}>Lender Matches</h1>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.95rem' }}>
            We are finding the best lenders for your application.
          </p>
        </div>
        <button 
          onClick={fetchData}
          style={{ 
            background: 'rgba(30, 41, 59, 0.6)',
            color: '#f8fafc', 
            border: '1px solid rgba(255,255,255,0.1)', 
            padding: '8px 16px', 
            borderRadius: '6px', 
            cursor: 'pointer',
            fontSize: '0.9rem'
          }}
        >
          Refresh
        </button>
      </div>

      {matches.length === 0 ? (
        <div style={{ 
          background: 'rgba(30, 41, 59, 0.5)', 
          borderRadius: '12px', 
          padding: '48px 24px', 
          textAlign: 'center',
          border: '1px dashed rgba(255,255,255,0.1)'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px', opacity: 0.5 }}>🔍</div>
          <h3 style={{ color: '#f8fafc', margin: '0 0 8px 0' }}>Searching for matches</h3>
          <p style={{ color: '#94a3b8', margin: 0 }}>
            Lenders are currently reviewing your application. Check back soon.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {matches.map(match => {
            const lender = lenders.find(l => l.id === match.lender_id);
            return <LenderMatchCard key={match.id} match={match} lender={lender} />;
          })}
        </div>
      )}

      {appStatus === 'OFFER_AVAILABLE' && (
        <div style={{ marginTop: '32px', textAlign: 'center' }}>
          <button 
            onClick={() => navigate(`/loan-applications/${id}/offers`)}
            style={{
              background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
              color: 'white', border: 'none', padding: '14px 28px', borderRadius: '8px',
              fontWeight: 600, fontSize: '1.1rem', cursor: 'pointer', 
              boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3)',
              width: '100%', maxWidth: '400px'
            }}
          >
            Review Loan Offers →
          </button>
        </div>
      )}
    </div>
  );
};
