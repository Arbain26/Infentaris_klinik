'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { Sidebar } from '@/components/Sidebar';
import { Header } from '@/components/Header';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { TransaksiView } from '@/components/TransaksiView';
import { StokView } from '@/components/StokView';
import { TransaksiModal } from '@/components/TransaksiModal';
import { StokModal } from '@/components/StokModal';
import { ResetSaldoModal } from '@/components/ResetSaldoModal';
import { PengaturanModal } from '@/components/PengaturanModal';
import { RestoreModal } from '@/components/RestoreModal';
import { InstallModal } from '@/components/InstallModal';
import { LoginScreen } from '@/components/LoginScreen';
import { UserManagementModal } from '@/components/UserManagementModal';
import { ChangePasswordModal } from '@/components/ChangePasswordModal';
import { AuthUser, PengaturanKlinik, Transaksi, StokBarang } from '@/lib/types';
import { api, clearAuthToken, getAuthToken, setOnUnauthorizedHandler } from '@/lib/api';

export default function Home() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(true);

  const [activeTab, setActiveTab] = useState<'transaksi' | 'stok'>('transaksi');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [pengaturan, setPengaturan] = useState<PengaturanKlinik | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  // Modals state
  const [isPengaturanOpen, setIsPengaturanOpen] = useState(false);
  const [isTransaksiModalOpen, setIsTransaksiModalOpen] = useState(false);
  const [editingTransaksi, setEditingTransaksi] = useState<Transaksi | null>(null);
  const [isStokModalOpen, setIsStokModalOpen] = useState(false);
  const [editingStok, setEditingStok] = useState<StokBarang | null>(null);
  const [isResetSaldoOpen, setIsResetSaldoOpen] = useState(false);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isUsersModalOpen, setIsUsersModalOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  const [currentSaldo, setCurrentSaldo] = useState<number>(0);

  const handleLogout = useCallback(() => {
    clearAuthToken();
    setCurrentUser(null);
    setPengaturan(null);
    setCategories([]);
    setIsUsersModalOpen(false);
    setIsPengaturanOpen(false);
    setIsRestoreModalOpen(false);
    setIsResetSaldoOpen(false);
    setIsTransaksiModalOpen(false);
    setIsStokModalOpen(false);
    setIsChangePasswordOpen(false);
  }, []);

  // Verify existing JWT session on startup
  useEffect(() => {
    setOnUnauthorizedHandler(handleLogout);

    const checkSession = async () => {
      const token = getAuthToken();
      if (!token) {
        setAuthChecking(false);
        return;
      }
      try {
        const user = await api.getMe();
        setCurrentUser(user);
      } catch {
        clearAuthToken();
        setCurrentUser(null);
      } finally {
        setAuthChecking(false);
      }
    };

    checkSession();
    return () => setOnUnauthorizedHandler(null);
  }, [handleLogout]);

  // PWA Service Worker Registration & Install Prompt Capture
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          console.log('PWA Service Worker registered:', reg.scope);
        })
        .catch((err) => {
          console.warn('PWA Service Worker registration notice:', err);
        });
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleNativeInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult && choiceResult.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    }
  };

  useEffect(() => {
    if (!currentUser) return;

    const fetchInitialData = async () => {
      try {
        const [pengaturanData, categoriesData, txRes] = await Promise.all([
          api.getPengaturan(),
          api.getKategori(),
          api.getTransaksi(),
        ]);
        setPengaturan(pengaturanData);
        setCategories(categoriesData);

        let masuk = 0;
        let keluar = 0;
        (txRes.data || []).forEach((t) => {
          const nom = Number(t.nominal) || 0;
          if (t.jenis === 'Pemasukan') masuk += nom;
          else keluar += nom;
        });
        setCurrentSaldo(masuk - keluar);
      } catch (err) {
        console.error('Failed to load initial data:', err);
      }
    };

    fetchInitialData();
  }, [currentUser, refreshTrigger]);

  const handleBackup = async () => {
    try {
      await api.downloadBackupJson();
    } catch (err: any) {
      alert(err.message || 'Gagal mengunduh cadangan JSON');
    }
  };

  const handleTriggerRefresh = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-500">
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-600" />
        <p className="text-xs font-semibold">Memeriksa sesi login...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setRefreshTrigger((prev) => prev + 1);
        }}
      />
    );
  }

  const isSuperAdmin = currentUser.role === 'SUPER_ADMIN';
  const canEdit = currentUser.role === 'SUPER_ADMIN' || currentUser.role === 'ADMIN';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex font-sans">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pengaturan={pengaturan}
        currentUser={currentUser}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onOpenAddTransaksi={() => {
          if (!canEdit) return;
          setEditingTransaksi(null);
          setIsTransaksiModalOpen(true);
        }}
        onOpenAddStok={() => {
          if (!canEdit) return;
          setEditingStok(null);
          setIsStokModalOpen(true);
        }}
        onOpenResetSaldo={() => isSuperAdmin && setIsResetSaldoOpen(true)}
        onOpenBackup={handleBackup}
        onOpenRestore={() => isSuperAdmin && setIsRestoreModalOpen(true)}
        onOpenPengaturan={() => isSuperAdmin && setIsPengaturanOpen(true)}
        onOpenUsers={() => isSuperAdmin && setIsUsersModalOpen(true)}
        onOpenChangePassword={() => setIsChangePasswordOpen(true)}
        onOpenInstall={() => setIsInstallModalOpen(true)}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activeTab={activeTab}
          pengaturan={pengaturan}
          currentUser={currentUser}
          onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
          onOpenAddTransaksi={() => {
            if (!canEdit) return;
            setEditingTransaksi(null);
            setIsTransaksiModalOpen(true);
          }}
          onOpenAddStok={() => {
            if (!canEdit) return;
            setEditingStok(null);
            setIsStokModalOpen(true);
          }}
          onOpenResetSaldo={() => isSuperAdmin && setIsResetSaldoOpen(true)}
          onOpenBackup={handleBackup}
          onOpenRestore={() => isSuperAdmin && setIsRestoreModalOpen(true)}
          onOpenPengaturan={() => isSuperAdmin && setIsPengaturanOpen(true)}
          onOpenUsers={() => isSuperAdmin && setIsUsersModalOpen(true)}
          onLogout={handleLogout}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 lg:pb-8">
          {activeTab === 'transaksi' ? (
            <TransaksiView
              pengaturan={pengaturan}
              categories={categories}
              canEdit={canEdit}
              isSuperAdmin={isSuperAdmin}
              onOpenAddModal={() => {
                if (!canEdit) return;
                setEditingTransaksi(null);
                setIsTransaksiModalOpen(true);
              }}
              onOpenResetSaldo={() => isSuperAdmin && setIsResetSaldoOpen(true)}
              onEditItem={(item) => {
                if (!canEdit) return;
                setEditingTransaksi(item);
                setIsTransaksiModalOpen(true);
              }}
              refreshTrigger={refreshTrigger}
              onTriggerRefresh={handleTriggerRefresh}
            />
          ) : (
            <StokView
              pengaturan={pengaturan}
              canEdit={canEdit}
              onOpenAddModal={() => {
                if (!canEdit) return;
                setEditingStok(null);
                setIsStokModalOpen(true);
              }}
              onEditItem={(item) => {
                if (!canEdit) return;
                setEditingStok(item);
                setIsStokModalOpen(true);
              }}
              refreshTrigger={refreshTrigger}
              onTriggerRefresh={handleTriggerRefresh}
            />
          )}
        </main>

        <footer className="border-t border-slate-200/80 bg-white py-4 px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500 mb-20 lg:mb-0">
          <p>
            &copy; {new Date().getFullYear()}{' '}
            <strong className="text-slate-700">
              {pengaturan?.nama_klinik || 'Klinik Pratama Aisyiyah Pangkajene'}
            </strong>
            . Sistem Laporan Keuangan &amp; Inventaris Klinik.
          </p>
        </footer>
      </div>

      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        canEdit={canEdit}
        onOpenAddModal={() => {
          if (!canEdit) return;
          if (activeTab === 'transaksi') {
            setEditingTransaksi(null);
            setIsTransaksiModalOpen(true);
          } else {
            setEditingStok(null);
            setIsStokModalOpen(true);
          }
        }}
        onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
      />

      {isSuperAdmin && (
        <>
          <PengaturanModal
            isOpen={isPengaturanOpen}
            onClose={() => setIsPengaturanOpen(false)}
            pengaturan={pengaturan}
            onSuccess={(updated) => {
              setPengaturan(updated);
              handleTriggerRefresh();
            }}
          />

          <ResetSaldoModal
            isOpen={isResetSaldoOpen}
            onClose={() => setIsResetSaldoOpen(false)}
            currentSaldo={currentSaldo}
            onSuccess={handleTriggerRefresh}
          />

          <RestoreModal
            isOpen={isRestoreModalOpen}
            onClose={() => setIsRestoreModalOpen(false)}
            onSuccess={handleTriggerRefresh}
          />

          <UserManagementModal
            isOpen={isUsersModalOpen}
            onClose={() => setIsUsersModalOpen(false)}
            currentUser={currentUser}
          />
        </>
      )}

      {canEdit && (
        <>
          <TransaksiModal
            isOpen={isTransaksiModalOpen}
            onClose={() => setIsTransaksiModalOpen(false)}
            initialData={editingTransaksi}
            categories={categories}
            onSuccess={handleTriggerRefresh}
          />

          <StokModal
            isOpen={isStokModalOpen}
            onClose={() => setIsStokModalOpen(false)}
            initialData={editingStok}
            onSuccess={handleTriggerRefresh}
          />
        </>
      )}

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />

      <InstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        onNativeInstall={handleNativeInstall}
        canNativeInstall={!!deferredPrompt}
      />
    </div>
  );
}
