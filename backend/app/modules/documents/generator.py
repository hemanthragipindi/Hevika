import uuid
from datetime import datetime
from decimal import Decimal
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch

import io
from app.core.s3 import s3_service

class DocumentGenerator:
    @staticmethod
    def generate_withdrawal_agreement(
        borrower_name: str,
        credit_account_id: str,
        amount: Decimal,
        platform_commission: Decimal,
        disbursement_amount: Decimal,
        interest_rate: Decimal,
        tenure_months: int,
        interest_amount: Decimal,
        total_repayment: Decimal,
        due_date: datetime,
        bank_account_last4: str
    ) -> dict:
        """
        Generates a formal PDF agreement for a withdrawal and saves it to S3.
        Returns the generated document metadata.
        """
        document_id = str(uuid.uuid4())
        storage_key = f"agreements/{document_id}.pdf"
        
        generated_at = datetime.now()
        version = 1 # E.g., version 1 of our standard agreement
        
        buffer = io.BytesIO()
        c = canvas.Canvas(buffer, pagesize=A4)
        width, height = A4
        
        # Header
        c.setFont("Helvetica-Bold", 18)
        c.drawString(1 * inch, height - 1 * inch, "Hevika Financial Services")
        c.setFont("Helvetica", 12)
        c.drawString(1 * inch, height - 1.3 * inch, "Credit Withdrawal Agreement")
        
        c.line(1 * inch, height - 1.5 * inch, width - 1 * inch, height - 1.5 * inch)
        
        # Document Details
        c.setFont("Helvetica", 10)
        c.drawString(1 * inch, height - 2 * inch, f"Document Reference: {document_id}")
        c.drawString(1 * inch, height - 2.2 * inch, f"Generated On: {generated_at.strftime('%d %b %Y %H:%M:%S')}")
        c.drawString(1 * inch, height - 2.4 * inch, f"Borrower: {borrower_name}")
        c.drawString(1 * inch, height - 2.6 * inch, f"Credit Account ID: {credit_account_id}")
        
        # Financial Terms
        c.setFont("Helvetica-Bold", 12)
        c.drawString(1 * inch, height - 3.2 * inch, "Financial Terms")
        c.line(1 * inch, height - 3.3 * inch, width - 1 * inch, height - 3.3 * inch)
        
        c.setFont("Helvetica", 10)
        c.drawString(1 * inch, height - 3.8 * inch, f"Withdrawal Amount: Rs. {amount:,.2f}")
        c.drawString(1 * inch, height - 4.0 * inch, f"Platform Commission: Rs. {platform_commission:,.2f}")
        c.drawString(1 * inch, height - 4.2 * inch, f"Disbursement Amount: Rs. {disbursement_amount:,.2f}")
        c.drawString(1 * inch, height - 4.4 * inch, f"Tenure: {tenure_months} Month(s)")
        c.drawString(1 * inch, height - 4.6 * inch, f"Interest Rate: {interest_rate}%")
        c.drawString(1 * inch, height - 4.8 * inch, f"Interest Amount: Rs. {interest_amount:,.2f}")
        
        c.setFont("Helvetica-Bold", 10)
        c.drawString(1 * inch, height - 5.2 * inch, f"Total Repayment: Rs. {total_repayment:,.2f}")
        c.drawString(1 * inch, height - 5.4 * inch, f"Due Date: {due_date.strftime('%d %b %Y')}")
        
        c.setFont("Helvetica", 10)
        c.drawString(1 * inch, height - 5.8 * inch, f"Disbursement Bank Account (Ending in): {bank_account_last4}")
        
        # Terms and Conditions
        c.setFont("Helvetica-Bold", 12)
        c.drawString(1 * inch, height - 6.4 * inch, "Terms & Conditions")
        c.line(1 * inch, height - 6.5 * inch, width - 1 * inch, height - 6.5 * inch)
        
        c.setFont("Helvetica", 10)
        terms = [
            "1. The Borrower agrees to repay the Total Repayment amount by the Due Date.",
            "2. Late payments may attract additional penalties as per Hevika's policy.",
            "3. The disbursed amount will be credited to the specified Bank Account.",
            "4. This agreement is electronically generated and acts as a binding contract",
            "   upon explicit acceptance by the Borrower via the Hevika platform.",
            "5. Platform commission is deducted upfront from the withdrawal amount."
        ]
        
        y_pos = height - 7.0 * inch
        for term in terms:
            c.drawString(1 * inch, y_pos, term)
            y_pos -= 0.2 * inch
            
        c.save()
        buffer.seek(0)
        
        # Upload to S3
        s3_service.upload_fileobj(buffer, storage_key, "application/pdf")
        
        return {
            "document_id": document_id,
            "version": version,
            "generated_at": generated_at,
            "storage_key": storage_key
        }
