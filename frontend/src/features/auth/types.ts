export interface User {
  id: string;
  email: string;
  user_type: string;
  roles: string[];
  permissions: string[];
}

export interface AuthTokens {
  access_token: string;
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
  phone?: string;
  user_type?: string;
}
