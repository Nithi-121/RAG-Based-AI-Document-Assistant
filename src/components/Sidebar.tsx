import React from 'react';
import { db, auth, signInWithGoogle } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Trash2, Clock, Plus, BarChart3, X } from 'lucide-react';
import { cn } from '../lib/utils';

interface SidebarProps {
  onSessionSelect: (sessionId: string, fileName: string, sourceText: string) => void;
  currentSessionId: string | null;
  onNewSession: () => void;
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  onSessionSelect, 
  currentSessionId, 
  onNewSession,
  isOpen,
  onClose
}) => {
  const [user] = useAuthState(auth);
  const [sessions, setSessions] = React.useState<any[]>([]);

  React.useEffect(() => {
    if (!user) {
      setSessions([]);
      return;
    }

    const sessionsRef = collection(db, 'users', user.uid, 'sessions');
    const q = query(sessionsRef, orderBy('lastMessageAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setSessions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => unsubscribe();
  }, [user]);

  const deleteSession = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid, 'sessions', id));
    if (currentSessionId === id) onNewSession();
  };

  const handleSessionClick = (session: any) => {
    onSessionSelect(session.id, session.fileName, session.sourceText);
    if (onClose) onClose();
  };

  return (
    <>
      {/* Mobile Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      <aside className={cn(
        "bg-[var(--color-bg-secondary)] border-r border-[var(--color-border)] flex flex-col transition-all duration-300 z-50",
        "fixed inset-y-0 left-0 w-72 lg:static lg:translate-x-0 lg:flex",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 border-b border-[var(--color-border)] flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => { onNewSession(); if(onClose) onClose(); }}>
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/20">D</div>
            <h1 className="text-lg font-bold tracking-tight">DocuMind</h1>
          </div>
          <button onClick={onClose} className="lg:hidden p-2 text-[var(--color-text-muted)]">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 p-4 flex flex-col gap-4 overflow-hidden">
          <button 
            onClick={() => { onNewSession(); if(onClose) onClose(); }}
            className="btn-primary w-full py-3 flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" /> New Document
          </button>
          
          <div className="mt-6 flex-1 overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between mb-4 px-2">
              <p className="text-[10px] uppercase tracking-widest text-[var(--color-text-muted)] font-bold">Session History</p>
              <Clock className="w-3 h-3 text-[var(--color-text-muted)]" />
            </div>
            
            <div className="space-y-4">
              {!user ? (
                <div className="px-4 py-8 text-center border-2 border-dashed border-[var(--color-border)] rounded-2xl bg-[var(--color-bg-primary)]">
                  <div className="w-10 h-10 bg-[var(--color-bg-tertiary)] rounded-full flex items-center justify-center mx-auto mb-4">
                    <Clock className="w-5 h-5 text-[var(--color-text-muted)]" />
                  </div>
                  <p className="text-xs font-bold text-[var(--color-text-primary)] mb-2">History is Locked</p>
                  <p className="text-[10px] text-[var(--color-text-muted)] leading-relaxed mb-6">
                    Sign in with Google to sync your document sessions across devices and revisit them anytime.
                  </p>
                  <button 
                    onClick={() => signInWithGoogle()}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-blue-500/10"
                  >
                    Enable History
                  </button>
                </div>
              ) : sessions.length === 0 ? (
                <div className="px-2 py-8 text-center border-2 border-dashed border-[var(--color-border)] rounded-2xl">
                   <p className="text-xs text-[var(--color-text-muted)] italic">No history yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <AnimatePresence>
                    {sessions.map((session) => (
                      <motion.div
                        key={session.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        onClick={() => handleSessionClick(session)}
                        className={cn(
                          "p-3 rounded-xl flex items-center gap-3 cursor-pointer group transition-all border border-transparent",
                          currentSessionId === session.id 
                            ? "bg-[var(--color-bg-tertiary)] border-[var(--color-accent)]/30" 
                            : "hover:bg-[var(--color-bg-tertiary)]"
                        )}
                      >
                        <div className={cn(
                          "w-8 h-8 rounded flex items-center justify-center text-[10px] font-bold",
                          currentSessionId === session.id ? "bg-blue-600 text-white" : "bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-muted)]"
                        )}>
                          {session.fileName.split('.').pop()?.toUpperCase().slice(0, 3)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={cn(
                            "text-[13px] font-medium truncate",
                            currentSessionId === session.id ? "text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--color-text-primary)]"
                          )}>
                            {session.fileName}
                          </p>
                          <p className="text-[10px] text-[var(--color-text-muted)] mt-0.5">
                            {session.lastMessageAt ? new Date(session.lastMessageAt?.seconds * 1000).toLocaleDateString() : 'Just now'}
                          </p>
                        </div>
                        <button 
                          onClick={(e) => deleteSession(e, session.id)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 text-[var(--color-text-muted)] hover:text-red-500 rounded-lg transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-[var(--color-border)]">
          <div className="p-4 rounded-xl bg-[var(--color-bg-tertiary)] border border-[var(--color-border)]">
             <div className="flex items-center gap-2 mb-2">
               <BarChart3 className="w-4 h-4 text-blue-500" />
               <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-secondary)]">Usage</span>
             </div>
             <div className="h-1.5 w-full bg-[var(--color-bg-primary)] rounded-full overflow-hidden">
               <div className="h-full bg-blue-500 w-[65%]" />
             </div>
             <p className="text-[9px] text-[var(--color-text-muted)] mt-2 font-medium">6.5MB / 50MB Knowledge used</p>
          </div>
        </div>
      </aside>
    </>
  );
};
