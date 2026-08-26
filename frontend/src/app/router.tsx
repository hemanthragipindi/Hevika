import { createBrowserRouter, Navigate } from 'react-router-dom';
import LoginPage from '../features/auth/pages/LoginPage';
import RegisterPage from '../features/auth/pages/RegisterPage';
import { PrivateRoute } from '../components/common/PrivateRoute';
import DashboardPage from '../features/dashboard/pages/DashboardPage';
import { PlaceholderPage } from '../components/common/PlaceholderPage';
import { DocumentsPage } from '../features/documents/pages/DocumentsPage';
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
        path: '/dashboard',
        element: (
          <PrivateRoute>
            <DashboardPage />
          </PrivateRoute>
        ),
      },
      // All pages are fully implemented
      {
        path: '/account',
        element: <PrivateRoute><MyAccountPage /></PrivateRoute>,
      },
      {
        path: '/profile',
        element: <PrivateRoute><ProfilePage /></PrivateRoute>,
      },
      {
        path: '/loans',
        element: <PrivateRoute><MyApplicationsPage /></PrivateRoute>,
      },
      {
        path: '/loans/:accountId',
        element: <PrivateRoute><MyLoanPage /></PrivateRoute>,
      },
      {
        path: '/loans/:accountId/schedule',
        element: <PrivateRoute><RepaymentSchedulePage /></PrivateRoute>,
      },
      {
        path: '/loan-application',
        element: <PrivateRoute><LoanApplicationPage /></PrivateRoute>,
      },
      {
        path: '/loan-applications/:id',
        element: <PrivateRoute><ApplicationDetailsPage /></PrivateRoute>,
      },
      {
        path: '/loan-applications/:id/matches',
        element: <PrivateRoute><LenderMatchesPage /></PrivateRoute>,
      },
      {
        path: '/loan-applications/:id/offers',
        element: <PrivateRoute><LoanOffersPage /></PrivateRoute>,
      },
      {
        path: '/loan-applications/:id/offer-accepted',
        element: <PrivateRoute><OfferConfirmationPage /></PrivateRoute>,
      },
      {
        path: '/disbursements/offer/:offerId',
        element: <PrivateRoute><DisbursementStatusPage /></PrivateRoute>,
      },
      {
        path: '/documents',
        element: <PrivateRoute><DocumentsPage /></PrivateRoute>,
      },
      {
        path: '/support',
        element: <PrivateRoute><SupportPage /></PrivateRoute>,
      },
      {
        path: '/settings',
        element: <PrivateRoute><SettingsPage /></PrivateRoute>,
      },
      {
        path: '/wallet',
        element: <PrivateRoute><WalletPage /></PrivateRoute>,
      },
      {
        path: '/wallet/add-money',
        element: <PrivateRoute><AddMoneyPage /></PrivateRoute>,
      },
      {
        path: '/wallet/withdraw',
        element: <PrivateRoute><WithdrawPage /></PrivateRoute>,
      },
      {
        path: '/wallet/transactions',
        element: <PrivateRoute><TransactionsPage /></PrivateRoute>,
      },
      {
        path: '/payments/processing',
        element: <PrivateRoute><PaymentProcessingPage /></PrivateRoute>,
      },
      {
        path: '/payments/success',
        element: <PrivateRoute><PaymentSuccessPage /></PrivateRoute>,
      },
      {
        path: '/payments/failed',
        element: <PrivateRoute><PaymentFailedPage /></PrivateRoute>,
      },
    ],
  },
]);
