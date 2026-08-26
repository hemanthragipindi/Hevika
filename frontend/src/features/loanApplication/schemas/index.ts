import { z } from 'zod';
import { LoanProductAvailable } from '../types';

export const createLoanApplicationSchema = (product: LoanProductAvailable) => {
  return z.object({
    requested_amount: z.coerce.number({ invalid_type_error: "Amount must be a number" })
      .min(product.min_amount, `Minimum amount is ₹${product.min_amount}`)
      .max(product.max_amount, `Maximum amount is ₹${product.max_amount}`),
    requested_tenure: z.coerce.number({ invalid_type_error: "Tenure must be a number" })
      .int("Tenure must be a whole number")
      .min(product.min_tenure, `Minimum tenure is ${product.min_tenure} months`)
      .max(product.max_tenure, `Maximum tenure is ${product.max_tenure} months`),
    purpose: z.string().min(1, "Purpose is required").max(500, "Purpose is too long").trim(),
  });
};

export type LoanApplicationFormData = z.infer<ReturnType<typeof createLoanApplicationSchema>>;
