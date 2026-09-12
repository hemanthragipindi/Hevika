import { createBrowserRouter, Navigate } from 'react-router-dom';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import { PrivateRoute } from '../components/common/PrivateRoute';
import { AppLayout } from '../layouts/AppLayout';
import DashboardPage from '../features/dashboard/pages/DashboardPage';
import { PlaceholderPage } from '../components/common/PlaceholderPage';
import { DocumentsPage } from '../features/documents/pages/DocumentsPage';
import { KycDocumentsPage } from '../features/kyc/pages/KycDocumentsPage';
import { MyAccountPage } from '../features/account/pages/MyAccountPage';
import { ProfilePage } from '../features/account/pages/ProfilePage';
import { LoanApplicationPage } from '../features/loanApplication/pages/LoanApplicationPage';
import { MyApplicationsPage } from '../features/loanApplication/pages/MyApplicationsPage';
import { ApplicationDetailsPage } from '../features/loanApplication/pages/ApplicationDetailsPage';
import { LenderMatchesPage } from '../features/lenderMatching/pages/LenderMatchesPage';
import { LoanOffersPage } from '../features/loanOffers/pages/LoanOffersPage';
import { OfferConfirmationPage } from '../features/loanOffers/pages/OfferConfirmationPage';
import { DisbursementStatusPage } from '../features/disbursements/pages/DisbursementStatusPage';
import { MyLoanPage } from '../features/loans/pages/MyLoanPage';
import { RepaymentSchedulePage } from '../features/loans/pages/RepaymentSchedulePage';
import { WalletPage } from '../features/wallet/pages/WalletPage';
import { AddMoneyPage } from '../features/wallet/pages/AddMoneyPage';
import { WithdrawPage } from '../features/wallet/pages/WithdrawPage';
import { TransactionsPage } from '../features/wallet/pages/TransactionsPage';
import { PaymentProcessingPage } from '../features/payments/pages/PaymentProcessingPage';
import { PaymentSuccessPage } from '../features/payments/pages/PaymentSuccessPage';
import { PaymentFailedPage } from '../features/payments/pages/PaymentFailedPage';
import { SupportPage } from '../features/support/pages/SupportPage';
import { SettingsPage } from '../features/settings/pages/SettingsPage';
import { App } from './App';

import { RequireBorrower } from '../components/common/RequireBorrower';
import { RequireKycApproved } from '../components/common/RequireKycApproved';
import { RequireKycInitiated } from '../components/common/RequireKycInitiated';
import { RequireAdmin } from '../components/common/RequireAdmin';
import { AdminKycDashboard } from '../features/admin/pages/AdminKycDashboard';
import { AdminKycDetail } from '../features/admin/pages/AdminKycDetail';
import { AdminCreditManagement } from '../features/admin/pages/AdminCreditManagement';
import { AdminCreditSettings } from '../features/admin/pages/AdminCreditSettings';
import { AdminRepaymentSettings } from '../features/admin/pages/AdminRepaymentSettings';
import { AdminRepayments } from '../features/admin/pages/AdminRepayments';
import { CreditOverviewPage } from '../features/credit/pages/CreditOverviewPage';
import { AdminUsersList } from '../features/admin/pages/AdminUsersList';
import { AdminTransactions } from '../features/admin/pages/AdminTransactions';
import { AdminWithdrawals } from '../features/admin/pages/AdminWithdrawals';
import { AdminAuditLogs } from '../features/admin/pages/AdminAuditLogs';

import AdminLoginPage from '../features/auth/pages/AdminLoginPage';
import { AdminLayout } from '../layouts/AdminLayout';
import { ErrorBoundary } from '../components/common/ErrorBoundary';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <ErrorBoundary />,
    children: [
      {
        path: '/',
        element: <Navigate to="/dashboard" replace />,
      },
      {
        path: '/login',
        element: <LoginPage />,
      },
      {
        path: '/admin/login',
        element: <AdminLoginPage />,
      },
      {
        path: '/register',
        element: <RegisterPage />,
      },
      {
        // Authenticated Borrower Routes wrapper
        element: (
          <PrivateRoute>
            <RequireKycInitiated>
              <AppLayout />
            </RequireKycInitiated>
          </PrivateRoute>
        ),
        children: [
          {
            path: '/dashboard',
            element: <DashboardPage />,
          },
          {
            path: '/account',
            element: <MyAccountPage />,
          },
          {
            path: '/profile',
            element: <ProfilePage />,
          },
          // Loan routes preserved but hidden from UI navigation per PRD
          {
            path: '/loans',
            element: <MyApplicationsPage />,
          },
          {
            path: '/loans/:accountId',
            element: <MyLoanPage />,
          },
          {
            path: '/loans/:accountId/schedule',
            element: <RepaymentSchedulePage />,
          },
          {
            path: '/loan-application',
            element: (
              <RequireKycApproved>
                <LoanApplicationPage />
              </RequireKycApproved>
            ),
          },
          {
            path: '/loan-applications/:id',
            element: <ApplicationDetailsPage />,
          },
          {
            path: '/loan-applications/:id/matches',
            element: <LenderMatchesPage />,
          },
          {
            path: '/loan-applications/:id/offers',
            element: (
              <RequireKycApproved>
                <LoanOffersPage />
              </RequireKycApproved>
            ),
          },
          {
            path: '/loan-applications/:id/offer-accepted',
            element: <OfferConfirmationPage />,
          },
          {
            path: '/disbursements/offer/:offerId',
            element: <DisbursementStatusPage />,
          },
          {
            path: '/documents',
            element: <DocumentsPage />,
          },
          {
            path: '/kyc',
            element: <KycDocumentsPage />,
          },
          {
            path: '/support',
            element: <SupportPage />,
          },
          {
            path: '/settings',
            element: <SettingsPage />,
          },
          {
            path: '/credit',
            element: <CreditOverviewPage />,
          },
          {
            path: '/credit/repayments',
            async lazy() {
              const { RepaymentsPage } = await import('../features/credit/pages/RepaymentsPage');
              return { Component: RepaymentsPage };
            }
          },
          {
            path: '/credit/repayments/:id',
            async lazy() {
              const { RepaymentDetailsPage } = await import('../features/credit/pages/RepaymentDetailsPage');
              return { Component: RepaymentDetailsPage };
            }
          },
          {
            path: '/wallet',
            element: <WalletPage />,
          },
          {
            path: '/wallet/add-money',
            element: <AddMoneyPage />,
          },
          {
            path: '/wallet/withdraw',
            element: <WithdrawPage />,
          },
          {
            path: '/wallet/transactions',
            element: <TransactionsPage />,
          },
          {
            path: '/payments/processing',
            element: <PaymentProcessingPage />,
          },
          {
            path: '/payments/success',
            element: <PaymentSuccessPage />,
          },
          {
            path: '/payments/failed',
            element: <PaymentFailedPage />,
          },
        ]
      },
      {
        // Authenticated Admin Routes wrapper
        element: (
          <PrivateRoute>
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          </PrivateRoute>
        ),
        children: [
          {
            path: '/admin/dashboard',
            element: <Navigate to="/admin/kyc" replace />,
          },
          {
            path: '/admin/kyc',
            element: <AdminKycDashboard />,
          },
          {
            path: '/admin/kyc/:userId',
            element: <AdminKycDetail />,
          },
          {
            path: '/admin/credit',
            element: <AdminCreditManagement />,
          },
          {
            path: '/admin/settings',
            element: <AdminCreditSettings />,
          },
          {
            path: '/admin/users',
            element: <AdminUsersList />,
          },
          {
            path: '/admin/transactions',
            element: <AdminTransactions />,
          },
          {
            path: '/admin/withdrawals',
            element: <AdminWithdrawals />,
          },
          {
            path: '/admin/audit',
            element: <AdminAuditLogs />,
          },
          {
            path: '/admin/repayments',
            element: <AdminRepayments />,
          },
          {
            path: '/admin/payment-settings',
            element: <AdminRepaymentSettings />,
          },
        ]
      }
    ],
  },
]);

