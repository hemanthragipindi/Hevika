import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../../services/api';
import { formatCurrency } from '../../../utils/formatters';
import { ArrowLeft, CheckCircle, AlertCircle, Clock } from 'lucide-react';

const loadRazorpay = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) { resolve(true); return; }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

interface Repayment {
  id: string;
  withdrawal_id: string;
  principal_due: string;
  interest_due: string;
  total_due: string;
  principal_paid: string;
  interest_paid: string;
  total_paid: string;
  remaining_principal: string;
  remaining_interest: string;
  remaining_amount: string;
  due_date: string;
  status: string;
}

export const RepaymentDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  useEffect(() => { loadRazorpay(); }, []);

  const { data: repayment, isLoading, error } = useQuery<Repayment>({
    queryKey: ['repayment', id],
    queryFn: async () => {
      const { data } = await api.get(`/credit/repayments/${id}`);
      return data;
    },
    enabled: !!id,
  });

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post(`/credit/repayments/${id}/create-order`);
      return data;
    },
  });

  const verifyPaymentMutation = useMutation({
    mutationFn: async (paymentData: Record<string, string>) => {
      const { data } = await api.post(`/credit/repayments/${id}/verify`, paymentData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['repayment', id] });
      queryClient.invalidateQueries({ queryKey: ['repayments'] });
      queryClient.invalidateQueries({ queryKey: ['credit-account'] });
    },
  });

  const handlePayment = async () => {
    setPaymentError(null);
    setPaymentLoading(true);
    try {
      const sdkLoaded = await loadRazorpay();
      if (!sdkLoaded) {
        setPaymentError('Could not load Razorpay. Check your internet connection.');
        return;
      }
      const order = await createOrderMutation.mutateAsync();
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_mock',
        amount: order.amount * 100,
        currency: order.currency || 'INR',
        name: 'Hevika',
        description: 'Credit Repayment',
        order_id: order.order_id,
        handler: async (response: any) => {
          try {
            await verifyPaymentMutation.mutateAsync({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            });
          } catch {
            setPaymentError('Payment verification failed. Please contact support.');
          }
        },
        theme: { color: '#0066ff' },
      };
      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', (res: any) => {
        setPaymentError(`Payment failed: ${res.error?.description || 'Unknown error'}`);
      });
      rzp.open();
    } catch (err: any) {
      setPaymentError(err?.response?.data?.detail || 'Could not initialize payment. Please try again.');
    } finally {
      setPaymentLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <div className="spinner" style={{ width: '32px', height: '32px', border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%' }} />
      </div>
    );
  }

  if (error || !repayment) {
    return (
      <div className="page-container">
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--error)' }}>
          <AlertCircle size={32} style={{ margin: '0 auto 1rem' }} />
          <p>Failed to load repayment details.</p>
          <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/credit/repayments')}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const isPaid = repayment.status === 'PAID';
  const isOverdue = !isPaid && new Date(repayment.due_date) < new Date();

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
        <button
          onClick={() => navigate('/credit/repayments')}
          style={{
            background: 'none', border: 'none', boxShadow: 'none',
            cursor: 'pointer', padding: '4px', color: 'var(--text-secondary)',
            display: 'flex', alignItems: 'center', borderRadius: '6px',
            transition: 'color 0.15s'
          }}
          onMouseOver={e => (e.currentTarget.style.color = 'var(--text-primary)')}
          onMouseOut={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
        >
          <ArrowLeft size={22} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>Repayment Details</h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.875rem' }}>View breakdown and pay your outstanding balance</p>
        </div>
      </div>

      {/* Main Summary */}
      <div className="card" style={{ background: 'var(--bg-secondary)', boxShadow: 'var(--shadow-inset)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '0 0 4px' }}>
              {isPaid ? 'Total Paid' : 'Total Remaining'}
            </p>
            <p style={{ fontSize: '2.5rem', fontWeight: 700, color: isPaid ? 'var(--success)' : 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
              {isPaid ? formatCurrency(Number(repayment.total_paid)) : formatCurrency(Number(repayment.remaining_amount))}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: '0 0 4px' }}>Due Date</p>
            <p style={{ fontWeight: 600, color: isOverdue ? 'var(--error)' : 'var(--text-primary)', margin: '0 0 8px' }}>
              {new Date(repayment.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '4px',
              padding: '3px 12px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600,
              background: isPaid ? 'rgba(34,197,94,0.12)' : isOverdue ? 'rgba(239,68,68,0.12)' : 'rgba(59,130,246,0.12)',
              color: isPaid ? 'var(--success)' : isOverdue ? 'var(--error)' : 'var(--primary)',
            }}>
              {isPaid ? <><CheckCircle size={12}/> Paid</> : isOverdue ? <><AlertCircle size={12}/> Overdue</> : <><Clock size={12}/> {repayment.status}</>}
            </span>
          </div>
        </div>

        {/* Breakdown Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          {/* Remaining column */}
          <div style={{ padding: '1.25rem', background: 'var(--bg-primary)', borderRadius: '12px', boxShadow: 'var(--shadow-outset)' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.75rem' }}>Remaining</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Principal</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatCurrency(Number(repayment.remaining_principal))}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Interest</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatCurrency(Number(repayment.remaining_interest))}</span>
              </div>
            </div>
          </div>
          {/* Paid column */}
          <div style={{ padding: '1.25rem', background: 'var(--bg-primary)', borderRadius: '12px', boxShadow: 'var(--shadow-outset)' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.75rem' }}>Paid So Far</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Principal</span>
                <span style={{ fontWeight: 600, color: 'var(--success)' }}>{formatCurrency(Number(repayment.principal_paid))}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Interest</span>
                <span style={{ fontWeight: 600, color: 'var(--success)' }}>{formatCurrency(Number(repayment.interest_paid))}</span>
              </div>
            </div>
          </div>
          {/* Total column */}
          <div style={{ padding: '1.25rem', background: 'var(--bg-primary)', borderRadius: '12px', boxShadow: 'var(--shadow-outset)' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.75rem' }}>Total Due</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Principal</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatCurrency(Number(repayment.principal_due))}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Interest</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatCurrency(Number(repayment.interest_due))}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Error */}
        {paymentError && (
          <div style={{ padding: '0.875rem 1rem', background: 'rgba(239,68,68,0.1)', color: 'var(--error)', borderRadius: '10px', fontSize: '0.875rem', marginBottom: '1rem' }}>
            {paymentError}
          </div>
        )}

        {/* Success */}
        {verifyPaymentMutation.isSuccess && (
          <div style={{ padding: '0.875rem 1rem', background: 'rgba(34,197,94,0.1)', color: 'var(--success)', borderRadius: '10px', fontSize: '0.875rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle size={16} /> Payment successful! Your repayment has been updated.
          </div>
        )}

        {/* Pay Now Button */}
        {!isPaid && Number(repayment.remaining_amount) > 0 && !verifyPaymentMutation.isSuccess && (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              className="btn btn-primary"
              style={{ padding: '0.875rem 2.5rem', fontSize: '1rem', minWidth: '180px' }}
              onClick={handlePayment}
              disabled={paymentLoading || createOrderMutation.isPending}
            >
              {paymentLoading || createOrderMutation.isPending ? 'Processing...' : '💳 Pay Now'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default RepaymentDetailsPage;
