from types import TracebackType
from typing import Type

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.exc import StaleDataError

from app.db.session import AsyncSessionLocal
from app.core.exceptions import StaleDataException

class UnitOfWork:
    def __init__(self, session_factory=AsyncSessionLocal):
        self.session_factory = session_factory
        self.session: AsyncSession | None = None
        self._nested_count = 0

    def _init_repositories(self):
        from app.modules.auth.repository import UserRepository, RefreshTokenRepository
        from app.modules.users.repository import UserProfileRepository, UserAddressRepository, UserEmploymentRepository, UserBankAccountRepository
        from app.modules.documents.repository import DocumentTypeRepository, DocumentRepository, DocumentVersionRepository, DocumentVerificationRepository
        from app.modules.kyc.repository import KycVerificationProviderRepository, KycRecordRepository, KycVerificationAttemptRepository, KycVerificationHistoryRepository
        from app.modules.lenders.repository import LenderRepository, LenderUserRepository
        from app.modules.loan_products.repository import LoanProductRepository, LenderProductRepository, EligibilityRuleRepository
        from app.modules.loan_applications.repository import LoanApplicationRepository, LoanApplicationStatusHistoryRepository, LoanApplicationDocumentRepository
        from app.modules.lender_matching.repository import LenderMatchRepository, LenderMatchStatusHistoryRepository, LoanOfferRepository, LoanOfferStatusHistoryRepository
        from app.modules.disbursements.repository import DisbursementRepository
        from app.modules.loan_servicing.repository import LoanAccountRepository, LoanAccountStatusHistoryRepository, RepaymentScheduleRepository, RepaymentRepository
        from app.modules.audit.repository import AuditLogRepository
        from app.modules.webhooks.repository import WebhookEventRepository
        from app.modules.wallet.repository import WalletRepository, WalletTransactionRepository
        from app.modules.payments.repository import PaymentIntentRepository, PaymentAttemptRepository
        from app.modules.notifications.push_token_repository import PushTokenRepository
        
        self.users = UserRepository(self.session)
        self.refresh_tokens = RefreshTokenRepository(self.session)
        self.user_profiles = UserProfileRepository(self.session)
        self.user_addresses = UserAddressRepository(self.session)
        self.user_employments = UserEmploymentRepository(self.session)
        self.user_bank_accounts = UserBankAccountRepository(self.session)
        self.document_types = DocumentTypeRepository(self.session)
        self.documents = DocumentRepository(self.session)
        self.document_versions = DocumentVersionRepository(self.session)
        self.document_verifications = DocumentVerificationRepository(self.session)
        self.kyc_providers = KycVerificationProviderRepository(self.session)
        self.kyc_records = KycRecordRepository(self.session)
        self.kyc_attempts = KycVerificationAttemptRepository(self.session)
        self.kyc_history = KycVerificationHistoryRepository(self.session)
        self.lenders = LenderRepository(self.session)
        self.lender_users = LenderUserRepository(self.session)
        self.loan_products = LoanProductRepository(self.session)
        self.lender_products = LenderProductRepository(self.session)
        self.eligibility_rules = EligibilityRuleRepository(self.session)
        self.loan_applications = LoanApplicationRepository(self.session)
        self.loan_application_status_history = LoanApplicationStatusHistoryRepository(self.session)
        self.loan_application_documents = LoanApplicationDocumentRepository(self.session)
        self.lender_matches = LenderMatchRepository(self.session)
        self.lender_match_history = LenderMatchStatusHistoryRepository(self.session)
        self.loan_offers = LoanOfferRepository(self.session)
        self.loan_offer_history = LoanOfferStatusHistoryRepository(self.session)
        self.disbursements = DisbursementRepository(self.session)
        self.loan_accounts = LoanAccountRepository(self.session)
        self.loan_account_history = LoanAccountStatusHistoryRepository(self.session)
        self.repayment_schedules = RepaymentScheduleRepository(self.session)
        self.repayments = RepaymentRepository(self.session)
        self.audit_logs = AuditLogRepository(self.session)
        self.webhook_events = WebhookEventRepository(self.session)
        self.wallets = WalletRepository(self.session)
        self.wallet_transactions = WalletTransactionRepository(self.session)
        self.payment_intents = PaymentIntentRepository(self.session)
        self.payment_attempts = PaymentAttemptRepository(self.session)
        self.push_tokens = PushTokenRepository(self.session)

    async def __aenter__(self):
        self._nested_count += 1
        if self._nested_count == 1:
            self.session = self.session_factory()
            self._init_repositories()
        return self

    async def __aexit__(
        self,
        exc_type: Type[BaseException] | None,
        exc_val: BaseException | None,
        exc_tb: TracebackType | None,
    ):
        self._nested_count -= 1
        if self._nested_count > 0:
            return False # Let exceptions propagate to the outer block

        try:
            if exc_type is not None:
                await self.rollback()
            else:
                try:
                    await self.commit()
                except StaleDataError as e:
                    await self.rollback()
                    raise StaleDataException("Optimistic locking failure: record was updated by another transaction.") from e
                except Exception:
                    await self.rollback()
                    raise
        finally:
            if self.session:
                await self.session.close()
                self.session = None

    async def commit(self):
        if self.session:
            await self.session.commit()

    async def rollback(self):
        if self.session:
            await self.session.rollback()
