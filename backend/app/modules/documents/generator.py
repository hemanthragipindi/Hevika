import os
import uuid
from datetime import datetime
from decimal import Decimal
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch

# Store locally in backend/storage/agreements
STORAGE_DIR = os.path.join(os.getcwd(), "storage", "agreements")

class DocumentGenerator:
    @staticmethod
    def generate_withdrawal_agreement(
        borrower_name: str,
        credit_account_id: str,
        amount: Decimal,
        interest_rate: Decimal,
        tenure_months: int,
        interest_amount: Decimal,
        total_repayment: Decimal,
        due_date: datetime,
        bank_account_last4: str
    ) -> dict:
        """
        Generates a formal PDF agreement for a withdrawal and saves it to storage.
        Returns the generated document metadata.
        """
        if not os.path.exists(STORAGE_DIR):
            os.makedirs(STORAGE_DIR, exist_ok=True)
            
        document_id = str(uuid.uuid4())
        filename = f"agreement_{document_id}.pdf"
        file_path = os.path.join(STORAGE_DIR, filename)
        
        generated_at = datetime.now()
        version = 1 # E.g., version 1 of our standard agreement
        
        c = canvas.Canvas(file_path, pagesize=A4)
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
        c.drawString(1 * inch, height - 4.0 * inch, f"Tenure: {tenure_months} Month(s)")
        c.drawString(1 * inch, height - 4.2 * inch, f"Interest Rate: {interest_rate}%")
        c.drawString(1 * inch, height - 4.4 * inch, f"Interest Amount: Rs. {interest_amount:,.2f}")
        
        c.setFont("Helvetica-Bold", 10)
        c.drawString(1 * inch, height - 4.8 * inch, f"Total Repayment: Rs. {total_repayment:,.2f}")
        c.drawString(1 * inch, height - 5.0 * inch, f"Due Date: {due_date.strftime('%d %b %Y')}")
        
        c.setFont("Helvetica", 10)
        c.drawString(1 * inch, height - 5.4 * inch, f"Disbursement Bank Account (Ending in): {bank_account_last4}")
        
        # Terms and Conditions
        c.setFont("Helvetica-Bold", 12)
        c.drawString(1 * inch, height - 6 * inch, "Terms & Conditions")
        c.line(1 * inch, height - 6.1 * inch, width - 1 * inch, height - 6.1 * inch)
        
        c.setFont("Helvetica", 10)
        terms = [
            "1. The Borrower agrees to repay the Total Repayment amount by the Due Date.",
            "2. Late payments may attract additional penalties as per Hevika's policy.",
            "3. The disbursed amount will be credited to the specified Bank Account.",
            "4. This agreement is electronically generated and acts as a binding contract",
            "   upon explicit acceptance by the Borrower via the Hevika platform."
        ]
        
        y_pos = height - 6.6 * inch
        for term in terms:
            c.drawString(1 * inch, y_pos, term)
            y_pos -= 0.2 * inch
            
        c.save()
        
        return {
            "document_id": document_id,
            "version": version,
            "generated_at": generated_at,
            "file_path": file_path
        }
