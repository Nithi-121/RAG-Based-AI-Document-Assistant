import React from 'react';
import { LogIn, LogOut } from 'lucide-react';
import { signInWithGoogle, logout, auth } from '../lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';

export const Auth: React.FC = () => {
  const [user, loading] = useAuthState(auth);

  if (loading) return <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse" />;

  if (user) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex flex-col items-end">
          <span className="text-sm font-bold text-[var(--color-text-primary)] truncate max-w-[150px]">
            {user.displayName}
          </span>
          <button 
            onClick={logout}
            className="text-[10px] uppercase tracking-widest text-[var(--color-text-muted)] hover:text-red-500 transition-colors flex items-center gap-1 font-bold"
          >
            Logout <LogOut className="w-3 h-3" />
          </button>
        </div>
        <img 
          src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
          className="w-10 h-10 rounded-xl border border-[var(--color-border)] shadow-sm"
          alt="Avatar"
        />
      </div>
    );
  }

  return (
    <button
      onClick={signInWithGoogle}
      className="btn-primary px-5 py-2.5 text-xs flex items-center gap-2"
    >
      <LogIn className="w-4 h-4" /> Google Sign In
    </button>
  );
};
