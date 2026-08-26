import uuid
from typing import List
from fastapi import APIRouter, Depends, status

from app.db.unit_of_work import UnitOfWork
from app.api.dependencies import get_uow
from app.api.auth_deps import require_permission, get_current_lender_id, get_current_user
from app.modules.loan_products.schemas import (
    LoanProductCreate, LoanProductResponse,
    LenderProductCreate, LenderProductResponse,
    EligibilityRuleCreate, EligibilityRuleResponse
)
from app.modules.loan_products.service import LoanProductService, LenderProductService

router = APIRouter(tags=["Loan Products"])

def get_loan_product_service(uow: UnitOfWork = Depends(get_uow)) -> LoanProductService:
    return LoanProductService(uow)

def get_lender_product_service(uow: UnitOfWork = Depends(get_uow)) -> LenderProductService:
    return LenderProductService(uow)

# --- Global Loan Products ---

@router.get("/loan-products/available", response_model=List[LoanProductResponse])
async def list_available_loan_products(
    _ = Depends(get_current_user),
    service: LoanProductService = Depends(get_loan_product_service)
):
    """
    List all active global loan products available for borrowers.
    """
    return await service.get_available_products()

@router.get("/loan-products", response_model=List[LoanProductResponse], dependencies=[Depends(require_permission("ADMIN_PRODUCT"))])
async def list_loan_products(
    service: LoanProductService = Depends(get_loan_product_service)
):
    """
    List all global loan products. Requires ADMIN_PRODUCT permission.
    """
    return await service.get_all_loan_products()

@router.get("/loan-products/{product_id}", response_model=LoanProductResponse, dependencies=[Depends(require_permission("ADMIN_PRODUCT"))])
async def get_loan_product(
    product_id: uuid.UUID,
    service: LoanProductService = Depends(get_loan_product_service)
):
    """
    Get a specific loan product. Requires ADMIN_PRODUCT permission.
    """
    return await service.get_loan_product(product_id)

@router.post("/loan-products", response_model=LoanProductResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_permission("ADMIN_PRODUCT"))])
async def create_loan_product(
    data: LoanProductCreate,
    service: LoanProductService = Depends(get_loan_product_service)
):
    """
    Create a new global loan product. Requires ADMIN_PRODUCT permission.
    """
    return await service.create_loan_product(data)

# --- Eligibility Rules ---

@router.get("/loan-products/{product_id}/rules", response_model=List[EligibilityRuleResponse], dependencies=[Depends(require_permission("ADMIN_PRODUCT"))])
async def list_eligibility_rules(
    product_id: uuid.UUID,
    service: LoanProductService = Depends(get_loan_product_service)
):
    """
    List eligibility rules for a loan product. Requires ADMIN_PRODUCT permission.
    """
    return await service.get_eligibility_rules(product_id)

@router.post("/loan-products/{product_id}/rules", response_model=EligibilityRuleResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_permission("ADMIN_PRODUCT"))])
async def add_eligibility_rule(
    product_id: uuid.UUID,
    data: EligibilityRuleCreate,
    service: LoanProductService = Depends(get_loan_product_service)
):
    """
    Add an eligibility rule to a loan product. Requires ADMIN_PRODUCT permission.
    """
    return await service.add_eligibility_rule(product_id, data)


# --- Lender Products ---

@router.get("/lender-products", response_model=List[LenderProductResponse], dependencies=[Depends(require_permission("LENDER_ADMIN"))])
async def list_lender_products(
    lender_id: uuid.UUID = Depends(get_current_lender_id),
    service: LenderProductService = Depends(get_lender_product_service)
):
    """
    List all active products for the current lender. Requires LENDER_ADMIN permission.
    """
    return await service.get_lender_products(lender_id)

@router.put("/lender-products", response_model=LenderProductResponse, dependencies=[Depends(require_permission("LENDER_ADMIN"))])
async def configure_lender_product(
    data: LenderProductCreate,
    lender_id: uuid.UUID = Depends(get_current_lender_id),
    service: LenderProductService = Depends(get_lender_product_service)
):
    """
    Configure/Activate a loan product for the current lender. Requires LENDER_ADMIN permission.
    """
    return await service.configure_lender_product(lender_id, data)
