
export type UserRole =
  | 'GUBERNUR'
  | 'SEKRETARIS_UMUM'
  | 'BENDAHARA_UMUM'
  | 'DEPARTEMEN_1'
  | 'DEPARTEMEN_2'
  | 'DEPARTEMEN_3'
  | 'DEPARTEMEN_4';

export const ROLE_LABELS: Record<UserRole, string> = {
  GUBERNUR: 'Gubernur BEM',
  SEKRETARIS_UMUM: 'Sekretaris Umum',
  BENDAHARA_UMUM: 'Bendahara Umum',
  DEPARTEMEN_1: 'Departemen IPO (Internal & Pengemb. Organisasi)',
  DEPARTEMEN_2: 'Departemen KONEKS (Koneksi Eksternal)',
  DEPARTEMEN_3: 'Departemen ADVO (Advokasi & Kesejahteraan Mahasiswa)',
  DEPARTEMEN_4: 'Departemen VISINFO (Visual Informasi & Branding)',
};

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department_id?: string | null;
  departemen?: string;
  avatarUrl?: string;
  createdAt?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface BackendUser {
  id: string;
  full_name: string;
  email: string;
  role: 'gub_wagub' | 'sekum' | 'bendum' | 'departemen';
  department_id: string | null;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: BackendUser;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string | null;
  created_at: string;
}

export interface DepartmentsResponse {
  success: boolean;
  message: string;
  total: number;
  departments: Department[];
}
