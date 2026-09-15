import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LenderMatchResponse } from '../types';
import { PublicLender } from '../../lenders/types';
import { lenderMatchingService } from '../services';
import { lendersService } from '../../lenders/services';
import { LenderMatchCard } from '../components/LenderMatchCard';
import { loanApplicationService } from '../../../services/loanApplications';
import { RadioTower, Search, Sparkles, TriangleAlert } from 'lucide-react';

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
      <div className="page-container" style={{ textAlign: 'center', marginTop: '4rem' }}>
        <div style={{ position: 'relative', width: '120px', height: '120px', margin: '0 auto 2rem auto' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, border: '4px solid rgba(59, 130, 246, 0.2)', borderRadius: '50%' }}></div>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, border: '4px solid transparent', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 1.5s cubic-bezier(0.68, -0.55, 0.265, 1.55) infinite' }}></div>
          <Search size={32} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} aria-hidden="true" />
        </div>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Finding the Best Lenders</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Scanning our network for optimal matches...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container" style={{ textAlign: 'center', marginTop: '4rem' }}>
        <div className="card" style={{ padding: '3rem', display: 'inline-block' }}>
          <TriangleAlert size={48} style={{ marginBottom: '1rem' }} aria-hidden="true" />
          <p style={{ color: 'var(--error)', fontWeight: 500, marginBottom: '1.5rem' }}>{error}</p>
          <button className="btn btn-primary" onClick={() => navigate(`/loan-applications/${id}`)}>
            Back to Details
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ maxWidth: '800px', margin: '0 auto', paddingTop: '2rem' }}>
      <button 
        onClick={() => navigate(`/loan-applications/${id}`)}
        style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 0, marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 500 }}
      >
        ← Back to Application
      </button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '2rem', fontWeight: 700 }}>Lender Matches</h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
            We are finding the best lenders for your application.
          </p>
        </div>
        <button 
          onClick={fetchData}
          className="btn btn-secondary"
          style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }}
        >
          Refresh Status
        </button>
      </div>

      {matches.length === 0 ? (
        <div className="card" style={{ 
          padding: '4rem 2rem', 
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Radar effect background */}
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '200px', height: '200px', background: 'radial-gradient(circle, rgba(59, 130, 246, 0.1) 0%, transparent 70%)', animation: 'pulse 2s infinite' }}></div>
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '300px', height: '300px', border: '1px solid rgba(59, 130, 246, 0.1)', borderRadius: '50%' }}></div>
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: '400px', height: '400px', border: '1px dashed rgba(59, 130, 246, 0.1)', borderRadius: '50%' }}></div>
          
          <div style={{ position: 'relative', zIndex: 1 }}>
            <RadioTower size={64} style={{ marginBottom: '1rem' }} aria-hidden="true" />
            <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', fontWeight: 600 }}>Analyzing Lender Network</h3>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto', lineHeight: 1.6 }}>
              Our matching engine is actively negotiating with lenders to get you the best possible terms. Please wait a moment.
            </p>
          </div>
          <style>{`
            @keyframes pulse {
              0% { transform: translate(-50%, -50%) scale(0.8); opacity: 0.5; }
              50% { transform: translate(-50%, -50%) scale(1.2); opacity: 0.8; }
              100% { transform: translate(-50%, -50%) scale(0.8); opacity: 0.5; }
            }
          `}</style>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {matches.map(match => {
            const lender = lenders.find(l => l.id === match.lender_id);
            return <LenderMatchCard key={match.id} match={match} lender={lender} />;
          })}
        </div>
      )}

      {appStatus === 'OFFER_AVAILABLE' && (
        <div style={{ marginTop: '3rem', textAlign: 'center' }}>
          <button 
            className="btn btn-primary"
            onClick={() => navigate(`/loan-applications/${id}/offers`)}
            style={{
              padding: '1rem 3rem',
              fontSize: '1.25rem',
              boxShadow: '0 8px 20px -8px rgba(37, 99, 235, 0.5)'
            }}
          >
            <Sparkles size={18} aria-hidden="true" /> Review Your Offers
          </button>
        </div>
      )}
    </div>
  );
};
