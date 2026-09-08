from fastapi import APIRouter

api_router = APIRouter()

from app.modules.auth.router import router as auth_router
api_router.include_router(auth_router, prefix="/auth", tags=["auth"])

from app.modules.users.router import router as users_router
api_router.include_router(users_router)

from app.modules.documents.router import router as documents_router
api_router.include_router(documents_router)

from app.modules.kyc.router import router as kyc_router
api_router.include_router(kyc_router)

from app.modules.admin.router import router as admin_router
api_router.include_router(admin_router)

from app.modules.lenders.router import router as lenders_router
api_router.include_router(lenders_router)

from app.modules.loan_products.router import router as loan_products_router
api_router.include_router(loan_products_router)

from app.modules.credit.router import router as credit_router
api_router.include_router(credit_router)

from app.modules.loan_applications.router import router as loan_applications_router
api_router.include_router(loan_applications_router)

from app.modules.lender_matching.router import router as lender_matching_router
api_router.include_router(lender_matching_router)

from app.modules.lender_matching.offer_router import router as loan_offers_router
api_router.include_router(loan_offers_router)

from app.modules.disbursements.router import router as disbursements_router
api_router.include_router(disbursements_router)

from app.modules.loan_servicing.router import router as loan_servicing_router
api_router.include_router(loan_servicing_router)

from app.modules.webhooks.router import router as webhooks_router
api_router.include_router(webhooks_router)

from app.modules.webhooks.razorpay_router import router as razorpay_webhooks_router
api_router.include_router(razorpay_webhooks_router)

from app.modules.wallet.router import router as wallet_router
api_router.include_router(wallet_router)

from app.modules.payments.router import router as payments_router
api_router.include_router(payments_router)

from app.modules.notifications.router import router as notifications_router
api_router.include_router(notifications_router)

from app.modules.support.router import router as support_router
api_router.include_router(support_router)

@api_router.get("/health", tags=["system"])
async def health_check():
    return {"status": "ok", "message": "API is healthy"}
