export interface User {
  id: string;
  email: string;
  user_type: string;
  roles: string[];
  permissions: string[];
  kyc_status: string;
  first_name?: string;
  last_name?: string;
}

export interface AuthTokens {
  access_token?: string;
  require_2fa?: boolean;
  temp_token?: string;
}

export interface UserMeResponse extends User {}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone: string;
  user_type?: string;
}

export interface SendOTPRequest {
  phone: string;
  purpose?: 'LOGIN' | 'REGISTER';
}

export interface VerifyOTPRequest {
  phone: string;
  otp: string;
}

export interface MobileLoginRequest {
  phone: string;
  otp: string;
}

export interface Setup2FAResponse {
  secret: string;
  provisioning_uri: string;
}
