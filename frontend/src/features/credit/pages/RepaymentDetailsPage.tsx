import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { formatCurrency } from '../../../utils/formatters';
import { Button } from '../../../components/ui/Button';

// Utility to load Razorpay SDK dynamically
const loadRazorpay = () => {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => {
      resolve(true);
    };
    script.onerror = () => {
      resolve(false);
    };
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
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);

  useEffect(() => {
    loadRazorpay();
  }, []);

  const { data: repayment, isLoading, error } = useQuery<Repayment>({
    queryKey: ['repayment', id],
    queryFn: async () => {
      const response = await fetch(`/api/v1/credit/repayments/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch repayment details');
      }
      return response.json();
    },
    enabled: !!id,
  });

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/v1/credit/repayments/${id}/create-order`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) {
        throw new Error('Failed to create payment order');
      }
      return response.json();
    },
  });

  const verifyPaymentMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/v1/credit/repayments/${id}/verify`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
        },
      });
      if (!response.ok) {
        throw new Error('Failed to verify payment');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['repayment', id] });
      queryClient.invalidateQueries({ queryKey: ['repayments'] });
      queryClient.invalidateQueries({ queryKey: ['credit-account'] });
    },
  });

  const handlePayment = async () => {
    try {
      setIsPaymentLoading(true);
      
      const order = await createOrderMutation.mutateAsync();
      
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_mock', // Fallback for dev if needed
        amount: order.amount * 100, // API creates amount in rupees, but razorpay needs paise
        currency: order.currency,
        name: 'Hevika',
        description: 'Credit Repayment',
        order_id: order.order_id,
        handler: async function (response: any) {
          // Verify on backend
          await verifyPaymentMutation.mutateAsync();
          alert('Payment Successful!');
        },
        prefill: {
          name: 'Borrower Name',
          email: 'borrower@example.com',
          contact: '9999999999'
        },
        theme: {
          color: '#0f172a'
        }
      };

      const rzp = new (window as any).Razorpay(options);
      
      rzp.on('payment.failed', function (response: any) {
        console.error(response.error);
        alert('Payment failed. Please try again.');
      });
      
      rzp.open();
    } catch (err) {
      console.error(err);
      alert('Could not initialize payment. Please try again.');
    } finally {
      setIsPaymentLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (error || !repayment) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500">Failed to load repayment details.</p>
        <Button className="mt-4" onClick={() => navigate('/credit/repayments')}>
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate('/credit/repayments')}
          className="p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>
        <div>
          <h1 className="text-3xl font-light text-gray-900 tracking-tight">Repayment Details</h1>
          <p className="text-gray-500 mt-1 font-light">View breakdown and pay your outstanding balance.</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary-400 to-primary-600"></div>
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
          <div>
            <p className="text-sm text-gray-500 uppercase tracking-wider mb-1">Total Remaining</p>
            <h2 className="text-4xl font-light tracking-tight text-gray-900">
              {formatCurrency(Number(repayment.remaining_amount))}
            </h2>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500 uppercase tracking-wider mb-1">Due Date</p>
            <p className="text-lg font-medium text-gray-900">
              {new Date(repayment.due_date).toLocaleDateString('en-IN', {
                day: 'numeric', month: 'long', year: 'numeric'
              })}
            </p>
            <span className={`mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              repayment.status === 'PAID' ? 'bg-green-100 text-green-800' :
              repayment.status === 'PARTIAL' ? 'bg-yellow-100 text-yellow-800' :
              'bg-blue-100 text-blue-800'
            }`}>
              {repayment.status}
            </span>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-8 mb-8">
          <h3 className="text-lg font-medium text-gray-900 mb-6">Payment Breakdown</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-gray-50">
                <span className="text-gray-500 font-light">Principal Remaining</span>
                <span className="font-medium text-gray-900">{formatCurrency(Number(repayment.remaining_principal))}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-gray-50">
                <span className="text-gray-500 font-light">Interest Remaining</span>
                <span className="font-medium text-gray-900">{formatCurrency(Number(repayment.remaining_interest))}</span>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-gray-50">
                <span className="text-gray-500 font-light">Principal Paid</span>
                <span className="font-medium text-gray-500">{formatCurrency(Number(repayment.principal_paid))}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-gray-50">
                <span className="text-gray-500 font-light">Interest Paid</span>
                <span className="font-medium text-gray-500">{formatCurrency(Number(repayment.interest_paid))}</span>
              </div>
            </div>
          </div>
        </div>

        {repayment.status !== 'PAID' && Number(repayment.remaining_amount) > 0 && (
          <div className="flex justify-end pt-6 border-t border-gray-100">
            <Button 
              size="lg" 
              className="rounded-full px-12"
              onClick={handlePayment}
              disabled={isPaymentLoading || createOrderMutation.isPending}
            >
              {isPaymentLoading || createOrderMutation.isPending ? 'Processing...' : 'Pay Now'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default RepaymentDetailsPage;
