import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { creditApi, CreditAccount, WithdrawalOptionsResponse, WithdrawPreviewResponse, GenerateAgreementResponse } from '../../../services/creditApi';
import { userApi } from '../../../services/userApi';
import { BankAccountForm } from '../components/BankAccountForm';
import { Card, CardContent } from '../../../components/ui/Card';
import { ArrowLeft, ArrowDownCircle, AlertCircle, CheckCircle2, FileText, Landmark, FileCheck, CircleDollarSign, CalendarDays } from 'lucide-react';

export const WithdrawPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [account, setAccount] = useState<CreditAccount | null>(null);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [options, setOptions] = useState<WithdrawalOptionsResponse | null>(null);
  const [fetching, setFetching] = useState(true);
  
  // Wizard state
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [amount, setAmount] = useState('');
  const [termId, setTermId] = useState('');
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [showAddBank, setShowAddBank] = useState(false);
  
  // Agreement state
  const [previewData, setPreviewData] = useState<WithdrawPreviewResponse | null>(null);
  const [agreementData, setAgreementData] = useState<GenerateAgreementResponse | null>(null);
  const [generatingAgreement, setGeneratingAgreement] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Submission state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setFetching(true);
    try {
      const [creditData, bankData, optionsData] = await Promise.all([
        creditApi.getAccount().catch(() => null),
        userApi.getBankAccounts().catch(() => []),
        creditApi.getWithdrawalOptions().catch(() => null)
      ]);
      setAccount(creditData);
      setBankAccounts(bankData);
      setOptions(optionsData);
      if (bankData.length > 0) {
        setSelectedBankId(bankData[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFetching(false);
    }
  };

  const handleNextStep1 = () => {
    if (!amount) {
      setError('Please select a withdrawal amount.');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleNextStep2 = async () => {
    if (!termId) {
      setError('Please select a repayment term.');
      return;
    }
    setError(null);
    
    // Fetch preview before going to Step 3
    try {
      setLoading(true);
      const preview = await creditApi.previewWithdrawal({
        amount: Number(amount),
        term_id: termId
      });
      setPreviewData(preview);
      setStep(3);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to generate preview.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAgreement = async () => {
    try {
      setGeneratingAgreement(true);
      setError(null);
      const agreement = await creditApi.generateAgreement({
        amount: Number(amount),
        term_id: termId
      });
      setAgreementData(agreement);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to generate formal document.');
    } finally {
      setGeneratingAgreement(false);
    }
  };

  const handleNextStep3 = () => {
    if (!agreementData || !agreedToTerms) {
      setError('Please generate and agree to the formal document.');
      return;
    }
    setError(null);
    setStep(4);
  };

  const handleNextStep4 = () => {
    if (!selectedBankId) {
      setError('Please select a bank account.');
      return;
    }
    setError(null);
    setStep(5);
  };

  const handleConfirmWithdraw = async () => {
    if (!agreementData) return;
    
    setLoading(true);
    setError(null);
    try {
      await creditApi.withdraw({
        amount: Number(amount),
        bank_account_id: selectedBankId,
        term_id: termId,
        agreement_document_id: agreementData.document_id,
        agreement_version: agreementData.version,
        agreement_accepted: agreedToTerms
      });
      
      // Delay slightly to allow the backend mock webhook to finish processing
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['credit'] });
        queryClient.invalidateQueries({ queryKey: ['withdrawals'] });
        navigate('/'); // Go back to dashboard on success
      }, 2500);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to process withdrawal.');
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <div className="spinner" style={{ width: '32px', height: '32px', border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%' }} />
      </div>
    );
  }

  if (!account || !options) {
    return (
      <div style={{ maxWidth: '600px', margin: '2rem auto', padding: '1rem' }}>
        <Card style={{ textAlign: 'center' }}>
          <CardContent style={{ padding: '3rem' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.05)', color: 'var(--error)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto' }}>
              <AlertCircle size={32} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '0.75rem' }}>Withdrawal Unavailable</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: 1.5 }}>
              You do not have an active credit account or withdrawal options available yet.
            </p>
            <button className="btn btn-primary" onClick={() => navigate('/dashboard')} style={{ width: '100%', maxWidth: '300px' }}>
              Return to Home
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Calculate progress width
  const progressPercent = ((step - 1) / 4) * 100;

  // Compute display amounts with fallback
  const fallbackAmounts = [1000, 2000, 3000, 5000, 10000, 20000];
  const displayAmounts = options.available_amounts.length > 0 
    ? options.available_amounts 
    : fallbackAmounts.filter(a => a <= account.available_credit);

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '1.5rem 1rem' }}>
      
      <button 
        onClick={() => navigate('/dashboard')} 
        style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', marginBottom: '1.5rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: 0, fontSize: '0.875rem' }}
      >
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      {/* Progress Bar */}
      <div style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
          <span style={{ color: 'var(--text-secondary)' }}>Step {step} of 5</span>
          <span style={{ color: 'var(--text-primary)' }}>
            {step === 1 && 'Amount'}
            {step === 2 && 'Term'}
            {step === 3 && 'Agreement'}
            {step === 4 && 'Bank'}
            {step === 5 && 'Confirm'}
          </span>
        </div>
        <div style={{ width: '100%', height: '8px', borderRadius: '4px', background: 'var(--bg-secondary)', boxShadow: 'var(--shadow-inset)', overflow: 'hidden' }}>
          <div style={{ width: `${progressPercent}%`, height: '100%', backgroundColor: 'var(--primary)', transition: 'width 0.3s ease', borderRadius: '4px' }} />
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.05)', color: 'var(--error)', borderRadius: '8px', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', alignItems: 'flex-start', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
          <AlertCircle size={18} style={{ marginTop: '0.125rem', flexShrink: 0 }} />
          <div style={{ fontSize: '0.875rem', lineHeight: 1.5 }}>{error}</div>
        </div>
      )}

      {/* STEP 1: Select Amount */}
      {step === 1 && (
        <Card>
          <CardContent style={{ padding: '2rem' }}>
            <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(0, 102, 255, 0.05)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                <CircleDollarSign size={28} />
              </div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 600, margin: '0 0 0.5rem 0' }}>How much do you need?</h1>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                Available: <span style={{ color: 'var(--success)', fontWeight: 600 }}>₹{account.available_credit.toLocaleString()}</span>
              </div>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {displayAmounts.length === 0 ? (
                <div style={{ padding: '1.5rem', background: 'var(--bg-hover)', borderRadius: '8px', textAlign: 'center', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                  No amounts available within your current limit.
                </div>
              ) : (
                <div className="grid-responsive" style={{ gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  {displayAmounts.map(amt => (
                    <div 
                      key={amt}
                      onClick={() => { setAmount(amt.toString()); setError(null); }}
                      style={{ 
                        padding: '1.25rem', 
                        borderRadius: '12px', 
                        background: 'var(--bg-secondary)',
                        boxShadow: amount === amt.toString() ? 'var(--shadow-inset)' : 'var(--shadow-outset)',
                        border: 'none',
                        cursor: 'pointer', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        position: 'relative',
                        transition: 'all 0.2s ease',
                        color: amount === amt.toString() ? 'var(--primary)' : 'var(--text-primary)'
                      }}
                    >
                      <span style={{ fontSize: '1.25rem', fontWeight: 600 }}>
                        ₹{amt.toLocaleString()}
                      </span>
                      {amount === amt.toString() && (
                        <div style={{ position: 'absolute', top: '-8px', right: '-8px', background: 'var(--bg-primary)', borderRadius: '50%' }}>
                          <CheckCircle2 size={24} color="var(--primary)" fill="currentColor" stroke="var(--bg-primary)" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              
              <button 
                onClick={handleNextStep1}
                disabled={!amount}
                className="btn btn-primary"
                style={{ padding: '1rem', fontSize: '1.05rem', marginTop: '0.5rem', width: '100%' }}
              >
                Continue
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 2: Select Repayment Term */}
      {step === 2 && (
        <Card>
          <CardContent style={{ padding: '2rem' }}>
            <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(0, 102, 255, 0.05)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                <CalendarDays size={28} />
              </div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 600, margin: '0 0 0.5rem 0' }}>Choose repayment term</h1>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                For withdrawal amount: <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>₹{Number(amount).toLocaleString()}</span>
              </div>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {options.allowed_terms.length === 0 ? (
                <div style={{ padding: '1.5rem', background: 'var(--bg-hover)', borderRadius: '8px', textAlign: 'center', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                  No terms available.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {options.allowed_terms.map(term => (
                    <div 
                      key={term.id}
                      onClick={() => { setTermId(term.id); setError(null); }}
                      style={{ 
                        padding: '1.25rem 1.5rem', 
                        borderRadius: '12px', 
                        background: 'var(--bg-secondary)',
                        boxShadow: termId === term.id ? 'var(--shadow-inset)' : 'var(--shadow-outset)',
                        border: 'none',
                        cursor: 'pointer', 
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'space-between',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '1.1rem', fontWeight: 600, color: termId === term.id ? 'var(--primary)' : 'var(--text-primary)', marginBottom: '0.25rem' }}>
                          {term.tenure_months} Months
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                          {term.interest_rate}% Interest Rate
                        </div>
                      </div>
                      <div style={{ width: '24px', height: '24px', borderRadius: '50%', border: `2px solid ${termId === term.id ? 'var(--primary)' : 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {termId === term.id && <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--primary)' }} />}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <button onClick={() => setStep(1)} className="btn btn-secondary" style={{ flex: 1, padding: '1rem' }} disabled={loading}>Back</button>
                <button 
                  onClick={handleNextStep2} 
                  disabled={!termId || loading}
                  className="btn btn-primary" 
                  style={{ flex: 1, padding: '1rem' }}
                >
                  {loading ? 'Processing...' : 'Continue'}
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 3: Review Terms & Generate Agreement */}
      {step === 3 && previewData && (
        <Card>
          <CardContent style={{ padding: '2rem' }}>
            <div style={{ marginBottom: '1.5rem' }}>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 600, margin: '0 0 0.5rem 0' }}>Review Details</h1>
              <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.95rem' }}>Generate and agree to the formal document.</p>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Summary Card */}
              <div style={{ background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '12px', boxShadow: 'var(--shadow-inset)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Principal Amount</span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>₹{previewData.amount.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Platform Commission</span>
                    <span style={{ fontWeight: 500, color: 'var(--error)' }}>-₹{previewData.platform_commission.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontWeight: 500 }}>Disbursement Amount</span>
                    <span style={{ fontWeight: 600, color: 'var(--success)' }}>₹{previewData.disbursement_amount.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Interest ({previewData.interest_rate}% for {previewData.tenure_months}m)</span>
                    <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>₹{previewData.interest_amount.toLocaleString()}</span>
                  </div>
                  
                  <div style={{ height: '1px', background: 'var(--border)', margin: '0.5rem 0' }}></div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', fontWeight: 500 }}>Total Repayment</span>
                    <span style={{ fontWeight: 700, fontSize: '1.2rem', color: 'var(--text-primary)' }}>₹{previewData.total_repayment.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Due Date</span>
                    <span style={{ fontWeight: 500, color: 'var(--primary)' }}>
                      {new Date(previewData.due_date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </div>
              </div>

              {!agreementData ? (
                <div style={{ textAlign: 'center', margin: '1rem 0' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--bg-hover)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                    <FileText size={24} />
                  </div>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.95rem', lineHeight: 1.5 }}>
                    To proceed, we need to generate a formal withdrawal agreement with these terms.
                  </p>
                  <button 
                    onClick={handleGenerateAgreement}
                    disabled={generatingAgreement}
                    className="btn btn-primary"
                    style={{ width: '100%', padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                  >
                    {generatingAgreement ? (
                      <>
                        <div className="spinner" style={{ width: '18px', height: '18px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%' }} />
                        Generating Document...
                      </>
                    ) : (
                      <>
                        <FileCheck size={18} /> Generate Formal Document
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div style={{ background: 'rgba(34, 197, 94, 0.05)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(34, 197, 94, 0.3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
                    <CheckCircle2 size={24} color="var(--success)" />
                    <h4 style={{ margin: 0, color: 'var(--success)', fontSize: '1.1rem', fontWeight: 600 }}>Document Ready</h4>
                  </div>
                  
                  <div style={{ marginBottom: '1.5rem' }}>
                    <a 
                      href={creditApi.getAgreementUrl(agreementData.document_id)} 
                      target="_blank" 
                      rel="noreferrer"
                      className="btn btn-outline" 
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', width: '100%', padding: '0.75rem', textDecoration: 'none' }}
                    >
                      <FileText size={18} /> View Document
                    </a>
                  </div>

                  <div>
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', cursor: 'pointer' }}>
                      <input 
                        type="checkbox" 
                        checked={agreedToTerms}
                        onChange={(e) => setAgreedToTerms(e.target.checked)}
                        style={{ marginTop: '0.25rem', width: '1.1rem', height: '1.1rem', accentColor: 'var(--primary)', cursor: 'pointer' }}
                      />
                      <div style={{ color: 'var(--text-primary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                        I have reviewed the formal agreement and accept the withdrawal terms, including the repayment amount and due date.
                      </div>
                    </label>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <button onClick={() => setStep(2)} className="btn btn-secondary" style={{ flex: 1, padding: '1rem' }}>Back</button>
                <button 
                  onClick={handleNextStep3} 
                  disabled={!agreementData || !agreedToTerms}
                  className="btn btn-primary" 
                  style={{ flex: 1, padding: '1rem' }}
                >
                  Continue
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* STEP 4: Select Bank Account */}
      {step === 4 && !showAddBank && (
        <Card>
          <CardContent style={{ padding: '2rem' }}>
            <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(0, 102, 255, 0.05)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                <Landmark size={28} />
              </div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 600, margin: '0 0 0.5rem 0' }}>Where should we send it?</h1>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                Select a bank account for deposit
              </div>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {bankAccounts.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', background: 'var(--bg-hover)', borderRadius: '12px', border: '1px dashed var(--border)' }}>
                  <Landmark size={32} color="var(--text-secondary)" style={{ marginBottom: '1rem', opacity: 0.5 }} />
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>No bank accounts added yet.</p>
                  <button onClick={() => setShowAddBank(true)} className="btn btn-primary">
                    Add Bank Account
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {bankAccounts.map((bank: any) => (
                    <div 
                      key={bank.id} 
                      onClick={() => setSelectedBankId(bank.id)}
                      style={{ 
                        padding: '1.25rem 1.5rem', 
                        borderRadius: '12px', 
                        background: 'var(--bg-secondary)',
                        boxShadow: selectedBankId === bank.id ? 'var(--shadow-inset)' : 'var(--shadow-outset)',
                        border: 'none',
                        cursor: 'pointer', 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '1rem',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: 'var(--bg-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                        <Landmark size={20} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '1.05rem', marginBottom: '0.25rem' }}>{bank.bank_name}</div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                          •••• {bank.account_number_masked.slice(-4)} | IFSC: {bank.ifsc_code}
                        </div>
                      </div>
                      <div style={{ width: '24px', height: '24px', borderRadius: '50%', border: `2px solid ${selectedBankId === bank.id ? 'var(--primary)' : 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {selectedBankId === bank.id && <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--primary)' }} />}
                      </div>
                    </div>
                  ))}
                  
                  <button 
                    onClick={() => setShowAddBank(true)} 
                    style={{ 
                      background: 'transparent', 
                      border: '1px dashed var(--primary)', 
                      padding: '1rem', 
                      borderRadius: '12px', 
                      color: 'var(--primary)', 
                      cursor: 'pointer', 
                      fontWeight: 500, 
                      marginTop: '0.5rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      transition: 'background 0.2s ease'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(0, 102, 255, 0.05)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    + Add new bank account
                  </button>
                </div>
              )}

              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <button onClick={() => setStep(3)} className="btn btn-secondary" style={{ flex: 1, padding: '1rem' }}>Back</button>
                <button 
                  onClick={handleNextStep4} 
                  disabled={!selectedBankId}
                  className="btn btn-primary" 
                  style={{ flex: 1, padding: '1rem' }}
                >
                  Continue
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add Bank Form (Sub-step of 4) */}
      {step === 4 && showAddBank && (
        <BankAccountForm 
          onCancel={() => setShowAddBank(false)}
          onSuccess={() => {
            setShowAddBank(false);
            fetchData(); // Refresh bank accounts
          }}
        />
      )}

      {/* STEP 5: Confirm & Mock Processing */}
      {step === 5 && previewData && (
        <Card>
          <CardContent style={{ padding: '2rem' }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                <div className="spinner" style={{ width: '48px', height: '48px', border: '4px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', margin: '0 auto 1.5rem auto' }} />
                <h2 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.75rem' }}>Processing Transfer</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0 }}>
                  Please do not close this window or navigate away.
                </p>
              </div>
            ) : (
              <>
                <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 500 }}>Transferring</div>
                  <div style={{ fontSize: '3.5rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1 }}>
                    ₹{previewData.disbursement_amount.toLocaleString()}
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '0.75rem' }}>
                    Principal: ₹{previewData.amount.toLocaleString()} | Commission: ₹{previewData.platform_commission.toLocaleString()}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
                  
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem', background: 'var(--bg-secondary)', borderRadius: '12px', boxShadow: 'var(--shadow-inset)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <Landmark size={20} color="var(--text-secondary)" />
                      <div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>To Bank Account</div>
                        <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{bankAccounts.find(b => b.id === selectedBankId)?.bank_name}</div>
                      </div>
                    </div>
                    <div style={{ fontWeight: 500 }}>•••• {bankAccounts.find(b => b.id === selectedBankId)?.account_number_masked.slice(-4)}</div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem', background: 'var(--bg-secondary)', borderRadius: '12px', boxShadow: 'var(--shadow-inset)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <CalendarDays size={20} color="var(--text-secondary)" />
                      <div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Repayment Due</div>
                        <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{new Date(previewData.due_date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</div>
                      </div>
                    </div>
                    <div style={{ fontWeight: 600, color: 'var(--primary)' }}>₹{previewData.total_repayment.toLocaleString()}</div>
                  </div>

                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button onClick={() => setStep(4)} className="btn btn-secondary" style={{ flex: 1, padding: '1rem' }}>Back</button>
                  <button 
                    onClick={handleConfirmWithdraw} 
                    className="btn btn-primary" 
                    style={{ flex: 2, padding: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontSize: '1.05rem' }}
                  >
                    <ArrowDownCircle size={18} /> Confirm Withdrawal
                  </button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
