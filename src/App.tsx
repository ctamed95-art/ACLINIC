import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { InstallApp } from '@/components/InstallApp';
import { PublicSite } from '@/components/public/PublicSite';
import { AdminLogin } from '@/components/admin/AdminLogin';
import { AdminPanel } from '@/components/admin/AdminPanel';

type View = 'public' | 'admin';

function AppContent() {
  const { session, loading } = useAuth();
  const [view, setView] = useState<View>(()=>/^\/admin(?:\.html|\/)?$/.test(window.location.pathname)?'admin':'public');

  useEffect(() => {
    if (view !== 'public' || loading) return;

    function handleAdminShortcut(event: KeyboardEvent) {
      if (event.key !== 'F2' || event.repeat || event.isComposing ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.defaultPrevented) return;
      event.preventDefault();
      setView('admin');
    }

    window.addEventListener('keydown', handleAdminShortcut);
    return () => window.removeEventListener('keydown', handleAdminShortcut);
  }, [view, loading]);

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (view === 'admin') {
    if (session) return <AdminPanel />;
    return <AdminLogin onBack={() => {window.history.replaceState(null,'','/');setView('public');}} />;
  }

  return <PublicSite onAdminAccess={() => {window.history.replaceState(null,'','/admin.html');setView('admin');}} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
      <InstallApp />
    </AuthProvider>
  );
}
