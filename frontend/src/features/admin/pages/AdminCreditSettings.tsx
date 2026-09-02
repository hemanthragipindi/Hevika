import React, { useState, useEffect } from 'react';
import { api } from '../../../services/api';
import { WithdrawalAmountOption, CreditTerm } from '@hevika/shared';
import '../../../styles/components.css';

export const AdminCreditSettings: React.FC = () => {
  const [amounts, setAmounts] = useState<WithdrawalAmountOption[]>([]);
  const [terms, setTerms] = useState<CreditTerm[]>([]);
  const [newAmount, setNewAmount] = useState('');
  const [newTenure, setNewTenure] = useState('');
  const [newInterest, setNewInterest] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const [resAmounts, resTerms] = await Promise.all([
        api.get('/admin/kyc/settings/amount-options'),
        api.get('/admin/kyc/settings/credit-terms')
      ]);
      setAmounts(resAmounts.data);
      setTerms(resTerms.data);
    } catch (error) {
      console.error('Failed to fetch settings', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAmount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAmount) return;
    try {
      await api.post('/admin/kyc/settings/amount-options', { amount: parseFloat(newAmount) });
      setNewAmount('');
      fetchSettings();
    } catch (error) {
      console.error(error);
    }
  };

  const handleAddTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenure || !newInterest) return;
    try {
      await api.post('/admin/kyc/settings/credit-terms', { 
        tenure_months: parseInt(newTenure), 
        interest_rate: parseFloat(newInterest) 
      });
      setNewTenure('');
      setNewInterest('');
      fetchSettings();
    } catch (error) {
      console.error(error);
    }
  };

  const toggleAmount = async (id: string) => {
    try {
      await api.put(`/admin/kyc/settings/amount-options/${id}/toggle`);
      fetchSettings();
    } catch (error) {
      console.error(error);
    }
  };

  const toggleTerm = async (id: string) => {
    try {
      await api.put(`/admin/kyc/settings/credit-terms/${id}/toggle`);
      fetchSettings();
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) {
    return <div className="card">Loading settings...</div>;
  }

  return (
    <div className="admin-page">
      <h2>Credit Settings</h2>
      
      <div className="card" style={{ marginBottom: '20px' }}>
        <h3>Withdrawal Amount Options</h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
          Define the standard withdrawal amounts available globally. Borrowers will only see amounts less than or equal to their available credit.
        </p>
        
        <form onSubmit={handleAddAmount} style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
          <input 
            type="number" 
            placeholder="Amount (e.g. 5000)" 
            className="input-field"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            required
          />
          <button type="submit" className="primary-button">Add Amount</button>
        </form>

        <table className="data-table">
          <thead>
            <tr>
              <th>Amount (₹)</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {amounts.map(opt => (
              <tr key={opt.id} style={{ opacity: opt.status === 'ACTIVE' ? 1 : 0.6 }}>
                <td>₹{opt.amount}</td>
                <td>
                  <span className={`status-badge ${opt.status.toLowerCase()}`}>
                    {opt.status}
                  </span>
                </td>
                <td>
                  <button className="secondary-button" onClick={() => toggleAmount(opt.id)}>
                    {opt.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
            {amounts.length === 0 && (
              <tr><td colSpan={3} style={{ textAlign: 'center' }}>No amounts configured</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Credit Terms (Tenure & Interest)</h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
          Define the standard loan tenures and their associated interest rates.
        </p>

        <form onSubmit={handleAddTerm} style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
          <input 
            type="number" 
            placeholder="Tenure (Months)" 
            className="input-field"
            value={newTenure}
            onChange={(e) => setNewTenure(e.target.value)}
            required
          />
          <input 
            type="number" 
            step="0.1"
            placeholder="Interest Rate (%)" 
            className="input-field"
            value={newInterest}
            onChange={(e) => setNewInterest(e.target.value)}
            required
          />
          <button type="submit" className="primary-button">Add Term</button>
        </form>

        <table className="data-table">
          <thead>
            <tr>
              <th>Tenure</th>
              <th>Interest Rate</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {terms.map(term => (
              <tr key={term.id} style={{ opacity: term.status === 'ACTIVE' ? 1 : 0.6 }}>
                <td>{term.tenure_months} Months</td>
                <td>{term.interest_rate}%</td>
                <td>
                  <span className={`status-badge ${term.status.toLowerCase()}`}>
                    {term.status}
                  </span>
                </td>
                <td>
                  <button className="secondary-button" onClick={() => toggleTerm(term.id)}>
                    {term.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
            {terms.length === 0 && (
              <tr><td colSpan={4} style={{ textAlign: 'center' }}>No terms configured</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
