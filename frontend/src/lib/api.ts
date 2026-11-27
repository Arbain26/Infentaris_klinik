import { PengaturanKlinik, Transaksi, StokBarang, PaginationInfo, AuthUser, UserRole } from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
const TOKEN_KEY = 'klinik_auth_token';

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearAuthToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY);
  }
}

let onUnauthorizedHandler: (() => void) | null = null;
export function setOnUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorizedHandler = fn;
}

async function fetchJson<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });

  if (res.status === 401 && endpoint !== '/auth/login') {
    clearAuthToken();
    if (onUnauthorizedHandler) onUnauthorizedHandler();
  }

  const json = await res.json();

  if (!res.ok || json.success === false) {
    throw new Error(json.message || `Request failed with status ${res.status}`);
  }

  return json;
}

export const api = {
  // Auth
  login: async (username: string, password: string) => {
    const res = await fetchJson<{
      success: boolean;
      message: string;
      access_token: string;
      user: AuthUser;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setAuthToken(res.access_token);
    return res;
  },

  getMe: async () => {
    const res = await fetchJson<{ success: boolean; data: AuthUser }>('/auth/me');
    return res.data;
  },

  changePassword: async (old_password: string, new_password: string) => {
    return fetchJson<{ success: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ old_password, new_password }),
    });
  },

  // User Management (Super Admin only)
  getUsers: async () => {
    const res = await fetchJson<{ success: boolean; data: AuthUser[] }>('/users');
    return res.data;
  },

  createUser: async (data: {
    username: string;
    nama_lengkap: string;
    password: string;
    role: UserRole;
    is_active?: boolean;
  }) => {
    return fetchJson<{ success: boolean; message: string; data: AuthUser }>('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateUser: async (
    id: number,
    data: {
      username?: string;
      nama_lengkap?: string;
      password?: string;
      role?: UserRole;
      is_active?: boolean;
    },
  ) => {
    return fetchJson<{ success: boolean; message: string; data: AuthUser }>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteUser: async (id: number) => {
    return fetchJson<{ success: boolean; message: string }>(`/users/${id}`, {
      method: 'DELETE',
    });
  },

  // Pengaturan & Kategori
  getPengaturan: async () => {
    const res = await fetchJson<{ success: boolean; data: PengaturanKlinik }>('/pengaturan');
    return res.data;
  },

  updatePengaturan: async (data: Partial<PengaturanKlinik>) => {
    const res = await fetchJson<{ success: boolean; message: string; data: PengaturanKlinik }>(
      '/pengaturan',
      {
        method: 'PUT',
        body: JSON.stringify(data),
      },
    );
    return res.data;
  },

  getKategori: async () => {
    const res = await fetchJson<{ success: boolean; data: string[] }>('/kategori');
    return res.data;
  },

  // Transaksi
  getTransaksi: async (params?: Record<string, string | number | undefined>) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          query.append(key, String(val));
        }
      });
    }
    const qStr = query.toString();
    const endpoint = `/transaksi${qStr ? `?${qStr}` : ''}`;
    return fetchJson<{
      success: boolean;
      count: number;
      pagination?: PaginationInfo;
      data: Transaksi[];
    }>(endpoint);
  },

  createTransaksi: async (data: Partial<Transaksi>) => {
    return fetchJson<{ success: boolean; message: string; data: Transaksi }>('/transaksi', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateTransaksi: async (id: number, data: Partial<Transaksi>) => {
    return fetchJson<{ success: boolean; message: string; data: Transaksi }>(`/transaksi/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteTransaksi: async (id: number) => {
    return fetchJson<{ success: boolean; message: string }>(`/transaksi/${id}`, {
      method: 'DELETE',
    });
  },

  resetSaldo: async (data: { target_saldo: number; tanggal?: string; keterangan?: string; mode?: string }) => {
    return fetchJson<{ success: boolean; message: string; data: any }>('/transaksi/reset-saldo', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Stok Barang
  getStokBarang: async (params?: Record<string, string | number | undefined>) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          query.append(key, String(val));
        }
      });
    }
    const qStr = query.toString();
    const endpoint = `/stok-barang${qStr ? `?${qStr}` : ''}`;
    return fetchJson<{
      success: boolean;
      count: number;
      pagination?: PaginationInfo;
      data: StokBarang[];
    }>(endpoint);
  },

  createStokBarang: async (data: Partial<StokBarang>) => {
    return fetchJson<{ success: boolean; message: string; data: StokBarang }>('/stok-barang', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateStokBarang: async (id: number, data: Partial<StokBarang>) => {
    return fetchJson<{ success: boolean; message: string; data: StokBarang }>(`/stok-barang/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  deleteStokBarang: async (id: number) => {
    return fetchJson<{ success: boolean; message: string }>(`/stok-barang/${id}`, {
      method: 'DELETE',
    });
  },

  // Backup & Restore & Health
  getBackupUrl: () => `${API_BASE}/backup`,
  downloadBackupJson: async () => {
    const token = getAuthToken();
    const res = await fetch(`${API_BASE}/backup`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error('Gagal mengunduh cadangan JSON');
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const dateStr = new Date().toISOString().split('T')[0];
    a.download = `backup_klinik_${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
  restoreBackup: async (payload: any) => {
    return fetchJson<{ success: boolean; message: string; restored: any }>('/restore', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  getHealth: async () => {
    return fetchJson<any>('/health');
  },
};
