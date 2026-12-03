import { useState } from 'react';
import { Lock, UserRound, Loader2, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface AdminLoginProps {
  onBack: () => void;
}

export function AdminLogin({ onBack }: AdminLoginProps) {
  const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setLoading(true);
    setError(null);
    const { error: signInError } = await signIn(username, password);
    setLoading(false);
    if (signInError) {
      setError(signInError);
    }
  }

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gradient-to-br from-neutral-950 via-neutral-900 to-black" />
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 50%, rgba(37,99,235,0.13) 0%, transparent 50%)`,
        }}
      />

      <div className="relative w-full max-w-md">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-neutral-500 hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Volver al sitio
        </button>

        <div className="rounded-2xl bg-gradient-to-b from-neutral-900 to-neutral-900/50 border border-neutral-800 p-8 shadow-2xl">
          <div className="text-center mb-8">
            <img src="/icons/icon-192.png" alt="" width="76" height="76" className="mx-auto mb-5 h-[76px] w-[76px] rounded-2xl ring-1 ring-blue-400/20 shadow-xl shadow-blue-500/15" />
            <h1 className="text-2xl font-bold text-white">Panel de administración</h1>
            <p className="text-sm text-neutral-400 mt-1">Acceso privado de ACLINIC</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-neutral-300 mb-1.5 block">Usuario</label>
              <div className="relative">
                <UserRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                <input
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Nombre de usuario"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-neutral-900 border border-neutral-800 text-white text-sm focus:border-sky-500 focus:outline-none transition-colors placeholder:text-neutral-600"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-neutral-300 mb-1.5 block">Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-neutral-900 border border-neutral-800 text-white text-sm focus:border-sky-500 focus:outline-none transition-colors placeholder:text-neutral-600"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl brand-button text-white font-bold text-sm transition-all hover:shadow-lg hover:shadow-red-600/20 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Iniciar sesión'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
