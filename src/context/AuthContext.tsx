import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { appApi } from '@/lib/api';

interface AdminSession { user: { username: string } }
interface AuthContextValue {
  session: AdminSession | null;
  loading: boolean;
  signIn: (username: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AdminSession | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active=true;
    appApi.session().then(({authenticated}) => {
      if(active) setSession(authenticated?{user:{username:'Administrador'}}:null);
    }).catch(()=>{if(active)setSession(null);}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[]);
  const signIn = async (username:string,password:string) => {
    try {
      await appApi.login(username,password);
      setSession({user:{username:'Administrador'}});
      return {error:null};
    } catch(err) {return {error:err instanceof Error?err.message:'Error de autenticación.'};}
  };
  const signOut = async () => {try{await appApi.logout();}finally{setSession(null);}};
  return <AuthContext.Provider value={{session,loading,signIn,signOut}}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const context=useContext(AuthContext);
  if(!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
