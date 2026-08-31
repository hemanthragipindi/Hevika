import React, { useState } from 'react';
import { useCreditAssessment, useEvaluateCredit, useSetMockBureau } from '../hooks/useCredit';
import { useAuthStore } from '../../../store/authStore';

export const CreditEligibilityPage: React.FC = () => {
  const { user } = useAuthStore();
  const { data: assessment, isLoading: isLoadingAssessment } = useCreditAssessment();
  const evaluateMutation = useEvaluateCredit();
  const setMockMutation = useSetMockBureau();

  const [mockData, setMockData] = useState({
    bureau_score: 750,
    monthly_income: 50000,
    existing_monthly_emi: 5000,
    total_outstanding_debt: 100000
  });

  const handleEvaluate = async () => {
    try {
      await evaluateMutation.mutateAsync();
    } catch (e: any) {
      alert(e.response?.data?.detail || "Evaluation failed");
    }
  };

  const handleSetMock = async () => {
    try {
      await setMockMutation.mutateAsync(mockData);
      alert("Mock data set successfully. You can now run evaluation.");
    } catch (e: any) {
      alert(e.response?.data?.detail || "Failed to set mock data");
    }
  };

  if (isLoadingAssessment) return <div className="page-container"><p>Loading...</p></div>;

  return (
    <div className="page-container">
      <div className="section stack-v" style={{ gap: '0.5rem' }}>
        <h1 className="section-title">Credit & Eligibility Check</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Assess your profile to find your maximum credit limit.</p>
      </div>

      <div className="stack-h" style={{ gap: '2rem', alignItems: 'flex-start' }}>
        {/* Main Assessment View */}
        <div className="card stack-v" style={{ flex: 2, gap: '1.5rem' }}>
          {!assessment ? (
            <div className="stack-v" style={{ alignItems: 'center', textAlign: 'center', padding: '2rem' }}>
              <span style={{ fontSize: '3rem' }}>📊</span>
              <h3>No Assessment Found</h3>
              <p style={{ color: 'var(--text-secondary)' }}>You haven't run a credit check yet.</p>
              <button 
                className="btn btn-primary" 
                onClick={handleEvaluate}
                disabled={evaluateMutation.isPending}
                style={{ marginTop: '1rem' }}
              >
                {evaluateMutation.isPending ? 'Evaluating...' : 'Run Eligibility Check'}
              </button>
            </div>
          ) : (
            <div className="stack-v" style={{ gap: '1rem' }}>
              <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0 }}>Latest Assessment</h3>
                <span className={`status-badge ${assessment.status === 'ELIGIBLE' ? 'success' : 'error'}`} style={{ backgroundColor: assessment.status === 'ELIGIBLE' ? 'var(--success)' : 'var(--error)', color: '#fff' }}>
                  {assessment.status}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                Date: {new Date(assessment.assessment_date).toLocaleString()}
              </p>

              {assessment.status === 'ELIGIBLE' && (
                <div style={{ padding: '1.5rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '8px', textAlign: 'center' }}>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', textTransform: 'uppercase', fontSize: '0.875rem', fontWeight: 600 }}>Approved Credit Limit</p>
                  <h2 style={{ margin: '0.5rem 0 0 0', color: 'var(--success)', fontSize: '2.5rem' }}>
                    ₹{assessment.calculated_max_limit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </h2>
                </div>
              )}

              <div className="stack-v" style={{ gap: '0.5rem', marginTop: '1rem' }}>
                <h4 style={{ margin: '0 0 0.5rem 0' }}>Rule Results</h4>
                {assessment.rule_results.map((r, i) => (
                  <div key={i} className="stack-h" style={{ justifyContent: 'space-between', padding: '0.75rem', backgroundColor: r.passed ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)', borderRadius: '4px' }}>
                    <span style={{ fontWeight: 500 }}>{r.rule.replace(/_/g, ' ')}</span>
                    <div className="stack-h" style={{ gap: '0.5rem', alignItems: 'center' }}>
                      {!r.passed && <span style={{ fontSize: '0.75rem', color: 'var(--error)' }}>{r.reason}</span>}
                      <span>{r.passed ? '✅' : '❌'}</span>
                    </div>
                  </div>
                ))}
              </div>

              <button 
                className="btn btn-secondary" 
                onClick={handleEvaluate}
                disabled={evaluateMutation.isPending}
                style={{ marginTop: '1rem' }}
              >
                {evaluateMutation.isPending ? 'Evaluating...' : 'Re-run Check'}
              </button>
            </div>
          )}
        </div>

        {/* Developer Mock Panel */}
        <div className="card stack-v" style={{ flex: 1, gap: '1rem', border: '1px solid var(--accent-primary)' }}>
          <div className="stack-h" style={{ justifyContent: 'space-between' }}>
            <h4 style={{ margin: 0, color: 'var(--accent-primary)' }}>Dev: Mock Bureau</h4>
            <span style={{ fontSize: '1.25rem' }}>🛠️</span>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0 }}>
            Inject test data before evaluating.
          </p>

          <div className="form-group">
            <label>Bureau Score</label>
            <input type="number" className="input-field" value={mockData.bureau_score} onChange={e => setMockData({...mockData, bureau_score: parseInt(e.target.value)})} />
          </div>
          <div className="form-group">
            <label>Monthly Income (₹)</label>
            <input type="number" className="input-field" value={mockData.monthly_income} onChange={e => setMockData({...mockData, monthly_income: parseInt(e.target.value)})} />
          </div>
          <div className="form-group">
            <label>Existing EMI (₹)</label>
            <input type="number" className="input-field" value={mockData.existing_monthly_emi} onChange={e => setMockData({...mockData, existing_monthly_emi: parseInt(e.target.value)})} />
          </div>
          <div className="form-group">
            <label>Total Debt (₹)</label>
            <input type="number" className="input-field" value={mockData.total_outstanding_debt} onChange={e => setMockData({...mockData, total_outstanding_debt: parseInt(e.target.value)})} />
          </div>

          <button className="btn btn-primary" onClick={handleSetMock} disabled={setMockMutation.isPending}>
            {setMockMutation.isPending ? 'Setting...' : 'Set Mock Data'}
          </button>
        </div>
      </div>
    </div>
  );
};
