import React, { useState, useEffect } from 'react';
import { DocumentUploader } from './components/DocumentUploader';
import { ChatInterface } from './components/ChatInterface';
import { Sidebar } from './components/Sidebar';
import { Auth } from './components/Auth';
import { ThemeToggle } from './components/ThemeToggle';
import { Sparkles, Files, FileText, LayoutDashboard, Share2, Info, Menu } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { db, auth } from './lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function App() {
  const [user] = useAuthState(auth);
  const [docContext, setDocContext] = useState<string | null>(null);
  const [filename, setFilename] = useState<string | null>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleUploadSuccess = async (text: string, name: string) => {
    setDocContext(text);
    setFilename(name);
    
    // If user is logged in, create a new session in Firebase
    if (user) {
      try {
        const sessionRef = await addDoc(collection(db, 'users', user.uid, 'sessions'), {
          userId: user.uid,
          fileName: name,
          sourceText: text,
          createdAt: serverTimestamp(),
          lastMessageAt: serverTimestamp(),
        });
        setCurrentSessionId(sessionRef.id);
      } catch (err) {
        console.error("Error creating session:", err);
      }
    }
  };

  const handleSessionSelect = (sessionId: string, name: string, text: string) => {
    setCurrentSessionId(sessionId);
    setFilename(name);
    setDocContext(text);
  };

  const reset = () => {
    setDocContext(null);
    setFilename(null);
    setCurrentSessionId(null);
  };

  return (
    <div className="flex h-screen bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] transition-colors duration-300">
      <Sidebar 
        onSessionSelect={handleSessionSelect} 
        currentSessionId={currentSessionId}
        onNewSession={reset}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-16 border-b border-[var(--color-border)] flex items-center justify-between px-4 sm:px-6 bg-[var(--color-bg-secondary)] z-20">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-tertiary)] rounded-lg transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="lg:hidden w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold text-white text-xs shadow-lg shadow-blue-500/20">D</div>
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-widest bg-[var(--color-bg-tertiary)] border border-[var(--color-border)] px-2 py-0.5 rounded">
                Doc AI
              </span>
              <div className="h-4 w-px bg-[var(--color-border)] mx-2"></div>
              {filename && (
                <span className="text-sm font-medium text-[var(--color-text-secondary)] truncate max-w-[200px]">
                  {filename}
                </span>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <div className="h-6 w-px bg-[var(--color-border)]"></div>
            <Auth />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto custom-scrollbar relative">
          <AnimatePresence mode="wait">
            {!docContext ? (
              <motion.div
                key="landing"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-4xl mx-auto px-6 py-12 lg:py-24 flex flex-col items-center"
              >
                <div className="text-center mb-16">
                  <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-accent-soft)] border border-[var(--color-accent)]/20 text-[var(--color-accent)] text-[10px] font-bold uppercase tracking-[0.2em] mb-8"
                  >
                    <Sparkles className="w-3 h-3" />
                    Advanced RAG Architecture
                  </motion.div>
                  <h2 className="text-4xl md:text-7xl font-extrabold tracking-tighter text-[var(--color-text-primary)] mb-6 leading-[0.95]">
                    Unlock your document's <span className="text-blue-600">hidden answers.</span>
                  </h2>
                  <p className="text-lg text-[var(--color-text-secondary)] max-w-2xl mx-auto leading-relaxed">
                    DocuMind uses state-of-the-art vector retrieval to transform stagnant data into active knowledge. 
                    Upload once, query forever.
                  </p>
                </div>

                <DocumentUploader onUploadSuccess={handleUploadSuccess} />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-24 w-full px-4">
                  {[
                    { icon: LayoutDashboard, title: "History Hub", desc: "Never lose a thought. All your document chats are securely synced and ready for revisit.", color: "blue" },
                    { icon: Share2, title: "Deep Synthesis", desc: "Our RAG pipeline ensures answers are highly correlated with your specific document page references.", color: "indigo" },
                    { icon: Info, title: "Privacy First", desc: "Document data is processed locally and stored securely with end-to-end cloud protection.", color: "blue" }
                  ].map((item, i) => (
                    <motion.div 
                      key={i}
                      whileHover={{ y: -5 }}
                      className="p-8 bg-[var(--color-bg-secondary)] rounded-3xl border border-[var(--color-border)] shadow-sm hover:shadow-xl transition-all"
                    >
                      <div className={`bg-blue-50 dark:bg-blue-900/20 p-3 rounded-2xl w-fit mb-6`}>
                        <item.icon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                      </div>
                      <h3 className="text-base font-bold text-[var(--color-text-primary)] mb-3">{item.title}</h3>
                      <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed">
                        {item.desc}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="chat-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full flex flex-col p-4 sm:p-8"
              >
                <ChatInterface 
                  context={docContext} 
                  documentName={filename!} 
                  sessionId={currentSessionId || undefined}
                  onReset={reset}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Detail Panel */}
      <AnimatePresence>
        {docContext && (
          <motion.aside 
            initial={{ x: 300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 300, opacity: 0 }}
            className="w-80 bg-[var(--color-bg-secondary)] border-l border-[var(--color-border)] p-8 flex flex-col gap-10 hidden xl:flex overflow-y-auto"
          >
            <div>
              <h3 className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-widest mb-6 border-b border-[var(--color-border)] pb-2 flex items-center justify-between">
                Knowledge Stats <Files className="w-3 h-3" />
              </h3>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-[var(--color-text-secondary)] font-medium">Context Precision</span>
                    <span className="text-blue-500 font-bold">99.2%</span>
                  </div>
                  <div className="h-1.5 bg-[var(--color-bg-tertiary)] rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 w-[99.2%] shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-2">
                    <span className="text-[var(--color-text-secondary)] font-medium">Semantic Relevance</span>
                    <span className="text-indigo-500 font-bold">87.5%</span>
                  </div>
                  <div className="h-1.5 bg-[var(--color-bg-tertiary)] rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500 w-[87.5%] shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-widest mb-6 border-b border-[var(--color-border)] pb-2">
                Active Process
              </h3>
              <div className="space-y-4">
                {[
                  { step: "01", name: "Parsing", color: "blue", status: "Done" },
                  { step: "02", name: "Embedding", color: "indigo", status: "Done" },
                  { step: "03", name: "Synthesis", color: "purple", status: "Live" }
                ].map((s, i) => (
                  <div key={i} className="flex items-center gap-4 group">
                    <span className="text-[10px] font-bold text-[var(--color-text-muted)] opacity-50">{s.step}</span>
                    <div className="flex-1 p-3 bg-[var(--color-bg-tertiary)] rounded-xl border border-[var(--color-border)] group-hover:border-blue-500/30 transition-all">
                      <div className="flex items-center justify-between">
                         <span className="text-xs font-bold text-[var(--color-text-primary)]">{s.name}</span>
                         <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded ${s.status === 'Live' ? 'bg-blue-600 text-white animate-pulse' : 'bg-[var(--color-bg-primary)] border border-[var(--color-border)] text-[var(--color-text-muted)]'}`}>{s.status}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-auto">
              <div className="p-6 rounded-3xl bg-blue-600 text-white shadow-xl shadow-blue-500/20 relative overflow-hidden group">
                <Sparkles className="absolute -right-4 -bottom-4 w-24 h-24 text-white/10 rotate-12 transition-transform group-hover:rotate-45 duration-700" />
                <p className="text-xs font-bold mb-2">Upgrade to Pro</p>
                <p className="text-[10px] leading-relaxed opacity-80 mb-4">
                  Get unlimited sessions, larger file support, and priority Gemini 1.5 Pro processing.
                </p>
                <button className="w-full py-2 bg-white text-blue-600 rounded-xl text-[10px] font-bold hover:bg-slate-50 transition-colors uppercase tracking-widest">
                  Learn More
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

