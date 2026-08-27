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

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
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
        path: '/register',
        element: <RegisterPage />,
      },
      {
        // Authenticated Routes wrapper
        element: (
          <PrivateRoute>
            <AppLayout />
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
            element: <LoanApplicationPage />,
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
            element: <LoanOffersPage />,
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
      }
    ],
  },
]);

