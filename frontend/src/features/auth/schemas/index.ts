import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const sendOtpSchema = z.object({
  phone: z.string().regex(/^\+\d{1,3}\d{10}$/, 'Please enter a valid 10-digit number with country code'),
});

export type SendOtpFormData = z.infer<typeof sendOtpSchema>;

export const verifyOtpSchema = z.object({
  otp: z.string().length(6, 'OTP must be exactly 6 digits'),
});

export type VerifyOtpFormData = z.infer<typeof verifyOtpSchema>;

export const mobileLoginSchema = z.object({
  phone: z.string().regex(/^\+\d{1,3}\d{10}$/, 'Please enter a valid 10-digit number with country code'),
  otp: z.string().length(6, 'OTP must be exactly 6 digits'),
});

export type MobileLoginFormData = z.infer<typeof mobileLoginSchema>;

export const registerSchema = z.object({
  first_name: z.string().min(2, 'First name must be at least 2 characters'),
  last_name: z.string().min(2, 'Last name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  phone: z.string().regex(/^\+\d{1,3}\d{10}$/, 'Please enter a valid 10-digit number with country code'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirm_password: z.string()
}).refine((data) => data.password === data.confirm_password, {
  message: "Passwords don't match",
  path: ["confirm_password"],
});

export type RegisterFormData = z.infer<typeof registerSchema>;
