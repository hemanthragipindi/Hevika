import uuid
import secrets
import string
from typing import List
from datetime import datetime

from app.db.unit_of_work import UnitOfWork
from app.core.exceptions import NotFoundException, ValidationException
from app.modules.loan_applications.model import LoanApplication, LoanApplicationStatusHistory, LoanApplicationDocument
from app.modules.loan_applications.schemas import LoanApplicationCreate, LoanApplicationUpdate, DocumentAttachmentRequest
from app.modules.eligibility.service import EligibilityEngine
from app.modules.audit.service import AuditService

class LoanApplicationService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    def _generate_app_number(self) -> str:
        # e.g., APP-XXXX-YYYY
        rand_suffix = ''.join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(8))
        return f"APP-{rand_suffix}"

    async def _add_status_history(self, application_id: uuid.UUID, new_status: str, changed_by: uuid.UUID, previous_status: str = None, reason: str = None, metadata: dict = None):
        history = LoanApplicationStatusHistory(
            application_id=application_id,
            previous_status=previous_status,
            new_status=new_status,
            changed_by=changed_by,
            reason=reason,
            history_metadata=metadata
        )
        self.uow.loan_application_status_history.add(history)

    async def get_application(self, application_id: uuid.UUID, user_id: uuid.UUID) -> LoanApplication:
        async with self.uow:
            app = await self.uow.loan_applications.get(application_id)
            if not app or app.user_id != user_id:
                raise NotFoundException("Loan application not found")
            return app

    async def get_user_applications(self, user_id: uuid.UUID) -> List[LoanApplication]:
        async with self.uow:
            return await self.uow.loan_applications.get_by_user_id(user_id)

    async def create_application(self, user_id: uuid.UUID, data: LoanApplicationCreate) -> LoanApplication:
        async with self.uow:
            product = await self.uow.loan_products.get(data.loan_product_id)
            if not product or product.status != "ACTIVE":
                raise ValidationException("Invalid or inactive loan product")

            # Validate limits
            if not (product.min_amount <= data.requested_amount <= product.max_amount):
                raise ValidationException(f"Requested amount must be between {product.min_amount} and {product.max_amount}")
            if not (product.min_tenure <= data.requested_tenure <= product.max_tenure):
                raise ValidationException(f"Requested tenure must be between {product.min_tenure} and {product.max_tenure}")

            # Check duplicate active application
            existing = await self.uow.loan_applications.get_active_application(user_id, data.loan_product_id)
            if existing:
                raise ValidationException("An active application already exists for this product")

            # Check Credit Account Available Limit
            from app.modules.credit.model import CreditAccount
            from sqlalchemy import select
            stmt = select(CreditAccount).where(CreditAccount.user_id == user_id, CreditAccount.status == "ACTIVE")
            credit_acc = await self.uow.session.scalar(stmt)
            if not credit_acc:
                raise ValidationException("You do not have an active credit account. Please complete KYC and await approval.")
            if data.requested_amount > credit_acc.available_credit:
                raise ValidationException(f"Requested amount (₹{data.requested_amount}) exceeds available credit (₹{credit_acc.available_credit})")


            app = LoanApplication(
                application_number=self._generate_app_number(),
                user_id=user_id,
                loan_product_id=data.loan_product_id,
                requested_amount=data.requested_amount,
                requested_tenure=data.requested_tenure,
                purpose=data.purpose,
                status="DRAFT"
            )
            self.uow.loan_applications.add(app)
            
            # Need to flush to get app.id for history
            await self.uow.session.flush()
            
            await self._add_status_history(app.id, "DRAFT", user_id)
            await self.uow.commit()
            return app

    async def update_application(self, application_id: uuid.UUID, user_id: uuid.UUID, data: LoanApplicationUpdate) -> LoanApplication:
        async with self.uow:
            app = await self.uow.loan_applications.get(application_id)
            if not app or app.user_id != user_id:
                raise NotFoundException("Loan application not found")

            if app.status != "DRAFT":
                raise ValidationException("Only applications in DRAFT status can be updated")

            if data.requested_amount is not None or data.requested_tenure is not None:
                # We need the product limits
                product = await self.uow.loan_products.get(app.loan_product_id)
                amount = data.requested_amount if data.requested_amount is not None else app.requested_amount
                tenure = data.requested_tenure if data.requested_tenure is not None else app.requested_tenure
                
                if not (product.min_amount <= amount <= product.max_amount):
                    raise ValidationException(f"Requested amount must be between {product.min_amount} and {product.max_amount}")
                if not (product.min_tenure <= tenure <= product.max_tenure):
                    raise ValidationException(f"Requested tenure must be between {product.min_tenure} and {product.max_tenure}")
                
                # Check Credit Account Available Limit
                from app.modules.credit.model import CreditAccount
                from sqlalchemy import select
                stmt = select(CreditAccount).where(CreditAccount.user_id == user_id, CreditAccount.status == "ACTIVE")
                credit_acc = await self.uow.session.scalar(stmt)
                if not credit_acc:
                    raise ValidationException("You do not have an active credit account.")
                if amount > credit_acc.available_credit:
                    raise ValidationException(f"Requested amount (₹{amount}) exceeds available credit (₹{credit_acc.available_credit})")

                app.requested_amount = amount
                app.requested_tenure = tenure

            if data.purpose is not None:
                app.purpose = data.purpose

            await self.uow.commit()
            return app

    async def attach_documents(self, application_id: uuid.UUID, user_id: uuid.UUID, data: DocumentAttachmentRequest):
        async with self.uow:
            app = await self.uow.loan_applications.get(application_id)
            if not app or app.user_id != user_id:
                raise NotFoundException("Loan application not found")
            
            if app.status != "DRAFT":
                raise ValidationException("Documents can only be attached to DRAFT applications")

            # Validate ownership of documents
            for doc_id in data.document_ids:
                doc = await self.uow.documents.get(doc_id)
                if not doc or doc.user_id != user_id:
                    raise ValidationException(f"Document {doc_id} not found or does not belong to user")

                from sqlalchemy import select
                stmt = select(LoanApplicationDocument).where(
                    LoanApplicationDocument.application_id == application_id,
                    LoanApplicationDocument.document_id == doc_id
                )
                existing = await self.uow.session.execute(stmt)
                if not existing.scalars().first():
                    app_doc = LoanApplicationDocument(
                        application_id=application_id,
                        document_id=doc_id
                    )
                    self.uow.loan_application_documents.add(app_doc)

            await self.uow.commit()

    async def submit_application(self, application_id: uuid.UUID, user_id: uuid.UUID) -> LoanApplication:
        # We need EligibilityEngine. We instantiate it with the SAME uow.
        engine = EligibilityEngine(self.uow)
        
        from app.modules.lender_matching.service import LenderMatchingService
        matcher = LenderMatchingService(self.uow)

        async with self.uow:
            app = await self.uow.loan_applications.get(application_id)
            if not app or app.user_id != user_id:
                raise NotFoundException("Loan application not found")

            if app.status != "DRAFT":
                raise ValidationException("Only DRAFT applications can be submitted")

            # Run eligibility
            eligibility_res = await engine.evaluate(user_id, app.loan_product_id)

            audit = AuditService(self.uow.session)
            if eligibility_res.eligible:
                prev_status = app.status
                app.status = "SUBMITTED"
                app.submitted_at = datetime.utcnow()
                await self._add_status_history(app.id, "SUBMITTED", user_id, previous_status=prev_status)
                await audit.log(
                    action="APPLICATION_SUBMITTED",
                    entity_type="LoanApplication",
                    entity_id=app.id,
                    actor_id=user_id,
                    actor_role="BORROWER",
                    old_values={"status": prev_status},
                    new_values={"status": "SUBMITTED"},
                )
                # Automatic Match trigger
                await matcher.match_application(app)
            else:
                # Store the failure in history metadata, remain DRAFT
                metadata = {
                    "event": "ELIGIBILITY_FAILED",
                    "failed_rules": [{"rule": r.rule, "reason": r.reason} for r in eligibility_res.failed_rules]
                }
                await self._add_status_history(app.id, "DRAFT", user_id, previous_status="DRAFT", reason="Eligibility failed", metadata=metadata)
                await audit.log(
                    action="ELIGIBILITY_FAILED",
                    entity_type="LoanApplication",
                    entity_id=app.id,
                    actor_id=user_id,
                    actor_role="BORROWER",
                    new_values=metadata,
                )
                
                # Notification outbox
                from app.modules.notifications.service import NotificationService
                NotificationService.create_notification(
                    db=self.uow.session,
                    user_id=user_id,
                    type="APPLICATION_ELIGIBILITY_FAILED",
                    title="Eligibility Failed",
                    message="Unfortunately, your loan application did not meet our eligibility criteria.",
                    entity_type="loan_application",
                    entity_id=app.id,
                    metadata_data=metadata,
                    deduplication_key=f"eligibility_fail_{app.id}"
                )

            await self.uow.commit()
            return app

    async def withdraw_application(self, application_id: uuid.UUID, user_id: uuid.UUID) -> LoanApplication:
        async with self.uow:
            app = await self.uow.loan_applications.get(application_id)
            if not app or app.user_id != user_id:
                raise NotFoundException("Loan application not found")

            if app.status not in ["DRAFT", "SUBMITTED"]:
                raise ValidationException("Cannot withdraw from current status")

            prev_status = app.status
            app.status = "WITHDRAWN"
            await self._add_status_history(app.id, "WITHDRAWN", user_id, previous_status=prev_status)

            await self.uow.commit()
            return app
