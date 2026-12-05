
'use client';

import { useState, useCallback } from 'react';
import {
  User,
  LoginCredentials,
  LoginResponse,
  DepartmentsResponse,
  UserRole,
} from '@/types/auth';
import { API_BASE_URL } from '@/lib/constants';

const TOKEN_KEY = 'bem_track_token';
const USER_KEY = 'bem_track_user';

const DEPARTMENT_ROLE_MAPPING: Record<string, UserRole> = {
  IPO: 'DEPARTEMEN_1',
  KONEKS: 'DEPARTEMEN_2',
  ADVOKESMA: 'DEPARTEMEN_3',
  VISINFO: 'DEPARTEMEN_4',
};

function notifyUserChanged() {
  window.dispatchEvent(new Event('bem_track_user_changed'));
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window === 'undefined') return null;

    try {
      const savedUser = localStorage.getItem(USER_KEY);
      const token = localStorage.getItem(TOKEN_KEY);

      if (savedUser && token) {
        return JSON.parse(savedUser) as User;
      }
    } catch {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(TOKEN_KEY);
    }

    return null;
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setIsLoading(true);
    setError(null);

    try {
      // 1. Login ke Backend
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      const result: LoginResponse = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Email atau password salah');
      }

      const backendUser = result.user;
      const token = result.token;

      let mappedRole: UserRole;
      let departmentName: string | undefined;

      // 2. Mapping role Backend ke Frontend
      switch (backendUser.role) {
        case 'gub_wagub':
          mappedRole = 'GUBERNUR';
          break;

        case 'sekum':
          mappedRole = 'SEKRETARIS_UMUM';
          break;

        case 'bendum':
          mappedRole = 'BENDAHARA_UMUM';
          break;

        case 'departemen': {
          if (!backendUser.department_id) {
            throw new Error('Akun departemen belum memiliki departemen.');
          }

          // 3. Ambil data departemen dari Backend
          const departmentResponse = await fetch(
            `${API_BASE_URL}/departments`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          const departmentResult: DepartmentsResponse =
            await departmentResponse.json();

          if (!departmentResponse.ok) {
            throw new Error(
              departmentResult.message || 'Gagal mengambil data departemen'
            );
          }

          const department = departmentResult.departments.find(
            (item) => item.id === backendUser.department_id
          );

          if (!department) {
            throw new Error('Departemen akun tidak ditemukan.');
          }

          const departmentRole = DEPARTMENT_ROLE_MAPPING[department.code];

          if (!departmentRole) {
            throw new Error('Kode departemen tidak dikenali.');
          }

          mappedRole = departmentRole;
          departmentName = department.name;
          break;
        }

        default:
          throw new Error('Role akun tidak dikenali.');
      }

      // 4. Bentuk data user sesuai kebutuhan Frontend
      const mappedUser: User = {
        id: backendUser.id,
        name: backendUser.full_name,
        email: backendUser.email,
        role: mappedRole,
        department_id: backendUser.department_id,
        departemen: departmentName,
      };

      // 5. Simpan JWT dan data user
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(mappedUser));

      setUser(mappedUser);
      notifyUserChanged();

      return mappedUser;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat login';

      setError(message);
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Sementara dipertahankan agar komponen demo lama tidak error.
  // Fitur pindah role tidak lagi diperbolehkan.
  const switchRole = useCallback((_role: string) => {
    console.warn('Fitur switch role demo sudah tidak digunakan.');
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);

    setUser(null);
    setError(null);
    notifyUserChanged();
  }, []);

  return {
    user,
    isAuthenticated: !!user,
    isLoading,
    error,
    login,
    switchRole,
    logout,
  };
}
