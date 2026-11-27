'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  Users,
  UserPlus,
  Edit,
  Trash2,
  Shield,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { api } from '@/lib/api';
import { AuthUser, UserRole } from '@/lib/types';

interface UserManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AuthUser;
}

const ROLE_LABELS: Record<UserRole, { label: string; desc: string; badgeClass: string }> = {
  SUPER_ADMIN: {
    label: 'Super Admin',
    desc: 'Akses penuh + kelola akun',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
  },
  ADMIN: {
    label: 'Admin (Editor)',
    desc: 'Lihat, tambah, edit, hapus data',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  USER: {
    label: 'User (Viewer)',
    desc: 'Hanya cek data (Read-Only)',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export const UserManagementModal: React.FC<UserManagementModalProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form state (null = list mode, object = create/edit mode)
  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [username, setUsername] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('USER');
  const [isActive, setIsActive] = useState(true);

  const loadUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.getUsers();
      setUsers(list);
    } catch (err: any) {
      setError(err.message || 'Gagal memuat daftar akun pengguna.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setIsCreating(false);
      setEditingUser(null);
      setSuccessMsg(null);
      setError(null);
      loadUsers();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const openCreateForm = () => {
    setEditingUser(null);
    setIsCreating(true);
    setUsername('');
    setNamaLengkap('');
    setPassword('');
    setRole('USER');
    setIsActive(true);
    setError(null);
    setSuccessMsg(null);
  };

  const openEditForm = (u: AuthUser) => {
    setIsCreating(false);
    setEditingUser(u);
    setUsername(u.username);
    setNamaLengkap(u.nama_lengkap);
    setPassword('');
    setRole(u.role);
    setIsActive(u.is_active);
    setError(null);
    setSuccessMsg(null);
  };

  const cancelForm = () => {
    setIsCreating(false);
    setEditingUser(null);
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    try {
      if (isCreating) {
        const res = await api.createUser({
          username: username.trim(),
          nama_lengkap: namaLengkap.trim(),
          password,
          role,
          is_active: isActive,
        });
        setSuccessMsg(res.message || 'Akun baru berhasil ditambahkan.');
      } else if (editingUser) {
        const res = await api.updateUser(editingUser.id, {
          username: username.trim(),
          nama_lengkap: namaLengkap.trim(),
          role,
          is_active: isActive,
          ...(password.trim() ? { password: password.trim() } : {}),
        });
        setSuccessMsg(res.message || 'Data akun berhasil diperbarui.');
      }
      setIsCreating(false);
      setEditingUser(null);
      await loadUsers();
    } catch (err: any) {
      setError(err.message || 'Gagal menyimpan data pengguna.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u: AuthUser) => {
    if (!confirm(`Hapus akun "${u.username}" (${u.nama_lengkap})?`)) return;
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await api.deleteUser(u.id);
      setSuccessMsg(res.message || 'Akun berhasil dihapus.');
      await loadUsers();
    } catch (err: any) {
      setError(err.message || 'Gagal menghapus akun.');
    }
  };

  const countByRole = {
    SUPER_ADMIN: users.filter((u) => u.role === 'SUPER_ADMIN').length,
    ADMIN: users.filter((u) => u.role === 'ADMIN').length,
    USER: users.filter((u) => u.role === 'USER').length,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100 my-6">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-800">
                Kelola Pengguna &amp; Hak Akses
              </h2>
              <p className="text-[11px] text-slate-500">
                Khusus Super Admin • Atur akun Admin (Editor) dan User (Viewer)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Role Count Summary */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="p-2.5 rounded-xl bg-purple-50/80 border border-purple-100">
              <span className="text-[10px] font-semibold text-purple-600 block">Super Admin</span>
              <span className="text-base font-extrabold text-purple-900">{countByRole.SUPER_ADMIN}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-50/80 border border-blue-100">
              <span className="text-[10px] font-semibold text-blue-600 block">Admin (Edit)</span>
              <span className="text-base font-extrabold text-blue-900">{countByRole.ADMIN}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-semibold text-slate-500 block">User (Cek Saja)</span>
              <span className="text-base font-extrabold text-slate-800">{countByRole.USER}</span>
            </div>
          </div>

          {error && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form Create / Edit User */}
          {(isCreating || editingUser) ? (
            <form onSubmit={handleSave} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-purple-600" />
                  <span>{isCreating ? 'Tambah Akun Baru' : `Edit Akun: ${editingUser?.username}`}</span>
                </h3>
                <button
                  type="button"
                  onClick={cancelForm}
                  className="text-xs text-slate-500 hover:text-slate-700 font-semibold"
                >
                  Kembali
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Username</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="cth: admin3"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={namaLengkap}
                    onChange={(e) => setNamaLengkap(e.target.value)}
                    placeholder="cth: Admin Keuangan"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isCreating ? 'Password' : 'Password Baru (opsional)'}
                  </label>
                  <input
                    type="password"
                    required={isCreating}
                    minLength={isCreating ? 6 : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isCreating ? 'Minimal 6 karakter' : 'Kosongkan jika tidak diganti'}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Hak Akses (Role)</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  >
                    <option value="ADMIN">Admin (Bisa Edit Isi Data)</option>
                    <option value="USER">User (Cuma Bisa Cek / Read-Only)</option>
                    <option value="SUPER_ADMIN">Super Admin (Kontrol Penuh)</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded text-purple-600 focus:ring-purple-500"
                />
                <span>Akun Aktif (dapat digunakan untuk login)</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={cancelForm}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-xl shadow-xs disabled:opacity-50"
                >
                  {saving ? 'Menyimpan...' : isCreating ? 'Buat Akun' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-700">Daftar Akun Terdaftar ({users.length})</p>
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-lg shadow-2xs transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Tambah User</span>
                </button>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Akun</th>
                        <th className="py-2.5 px-3">Role &amp; Izin</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                        <th className="py-2.5 px-3 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {loading ? (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-slate-400">
                            <RefreshCw className="w-4 h-4 animate-spin inline mr-1.5" />
                            Memuat pengguna...
                          </td>
                        </tr>
                      ) : (
                        users.map((u) => {
                          const meta = ROLE_LABELS[u.role];
                          const isSelf = u.id === currentUser.id;
                          return (
                            <tr key={u.id} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-3">
                                <div className="font-bold text-slate-900">
                                  {u.nama_lengkap}{' '}
                                  {isSelf && (
                                    <span className="text-[10px] text-purple-600 font-semibold">(Anda)</span>
                                  )}
                                </div>
                                <div className="text-[11px] font-mono text-slate-500">@{u.username}</div>
                              </td>
                              <td className="py-2.5 px-3">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badgeClass}`}
                                >
                                  {meta.label}
                                </span>
                                <span className="block text-[10px] text-slate-400 mt-0.5">{meta.desc}</span>
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    u.is_active
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-rose-100 text-rose-700'
                                  }`}
                                >
                                  {u.is_active ? 'Aktif' : 'Nonaktif'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                <div className="flex items-center justify-center gap-1">
                                  <button
                                    onClick={() => openEditForm(u)}
                                    title="Edit / Reset Password"
                                    className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  {!isSelf && (
                                    <button
                                      onClick={() => handleDelete(u)}
                                      title="Hapus Akun"
                                      className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

