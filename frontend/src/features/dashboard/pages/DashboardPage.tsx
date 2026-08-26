import { useEffect, useState } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { DashboardHeader } from '../components/DashboardHeader';
import { DashboardSidebar } from '../components/DashboardSidebar';
import { WalletCard } from '../components/WalletCard';
import { LoanOverviewCard } from '../components/LoanOverviewCard';
import { QuickActions } from '../components/QuickActions';
import { RecentTransactions } from '../components/RecentTransactions';
import { AccountStatusCard } from '../components/AccountStatusCard';
import { NotificationPreview } from '../components/NotificationPreview';
import { walletService } from '../../wallet/services';
import { loansService } from '../../loans/services';
import { notificationApi } from '../../../services/notificationApi';
import '../styles/dashboard.css';

interface DashboardWallet { balance: number; }
interface DashboardLoan { status: string; }
interface DashboardTransaction {
  id: string;
  type: string;
  amount: number;
  status: string;
  created_at: string;
  description: string;
}
interface DashboardAccountStatus { profileComplete: boolean; kycStatus: 'Verified' | 'Pending' | 'Not Submitted'; }

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [wallet, setWallet] = useState<DashboardWallet | null>(null);
  const [loan, setLoan] = useState<DashboardLoan | null>(null);
  const [transactions, setTransactions] = useState<DashboardTransaction[]>([]);
  const [accountStatus, setAccountStatus] = useState<DashboardAccountStatus | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Fetching real data
        const [walletData, loansData, txData, _unreadCount] = await Promise.all([
          walletService.getWallet().catch(e => { throw new Error('Failed to load wallet'); }),
          loansService.getMyLoans().catch(e => { throw new Error('Failed to load loans'); }),
          walletService.getTransactions().catch(e => { throw new Error('Failed to load transactions'); }),
          notificationApi.getUnreadCount().catch(e => 0), // Notifications failing shouldn't break the whole dashboard
        ]);

        if (mounted) {
          setWallet({ balance: Number(walletData.balance) });
          setLoan({ status: loansData.length > 0 ? 'ACTIVE' : 'NO_LOAN' });
          setTransactions(txData.map(tx => ({
            id: tx.id,
            type: tx.type,
            amount: Number(tx.amount),
            status: tx.status,
            created_at: tx.created_at,
            description: tx.description || tx.type
          })));
          setAccountStatus({ profileComplete: true, kycStatus: 'Verified' }); // TODO: Replace with real KYC when ready
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message || 'Unable to load account information.');
          console.error(err);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      mounted = false;
    };
  }, []);

  const getFirstName = () => {
    if (!user) return 'User';
    // If the backend returns a firstName we can use it, else fallback to email prefix
    // (user object currently has id, email, user_type, roles, permissions)
    return user.email?.split('@')[0] || 'User';
  };

  return (
    <div className="dashboard-layout">
      <DashboardSidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      
      <main className="dashboard-main">
        <DashboardHeader onMenuClick={() => setIsSidebarOpen(true)} />
        
        <div className="dashboard-content">
          <div className="welcome-section">
            <h1 className="welcome-title">Welcome back, {getFirstName()}</h1>
            <p className="welcome-subtitle">Here's your financial overview.</p>
          </div>

          {error && (
            <div style={{ padding: '1rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: '8px', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{error}</span>
              <button onClick={() => window.location.reload()} style={{ padding: '0.5rem 1rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Retry</button>
            </div>
          )}

          {isLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
              Loading account information...
            </div>
          ) : (
            <div className="dashboard-grid">
              <WalletCard balance={wallet?.balance || 0} />
              <LoanOverviewCard status={loan?.status || 'NO_LOAN'} />
              <QuickActions />
              <RecentTransactions transactions={transactions} />
              <div style={{ gridColumn: 'span 4', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <AccountStatusCard 
                  profileComplete={accountStatus?.profileComplete || false} 
                  kycStatus={accountStatus?.kycStatus || 'Not Submitted'} 
                />
                <NotificationPreview />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
