import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Loader2, MessageSquare, Trash2, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { askGemini } from '../services/gemini';
import ReactMarkdown from 'react-markdown';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: any;
}

interface ChatInterfaceProps {
  context: string;
  documentName: string;
  sessionId?: string;
  onReset: () => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ context, documentName, sessionId, onReset }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [user] = useAuthState(auth);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load messages from Firestore if sessionId exists
  useEffect(() => {
    if (!user || !sessionId) {
      setMessages([]);
      return;
    }

    const messagesRef = collection(db, 'users', user.uid, 'sessions', sessionId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => doc.data() as Message);
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [user, sessionId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    
    // Optimistic update if NOT using Firebase (demo mode)
    if (!user || !sessionId) {
      setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    } else {
      // Save user message to Firebase
      const messagesRef = collection(db, 'users', user.uid, 'sessions', sessionId, 'messages');
      await addDoc(messagesRef, {
        role: 'user',
        content: userMessage,
        timestamp: serverTimestamp()
      });
      
      // Update session last modified
      const sessionRef = doc(db, 'users', user.uid, 'sessions', sessionId);
      await updateDoc(sessionRef, { lastMessageAt: serverTimestamp() });
    }

    setIsLoading(true);

    try {
      const response = await askGemini(userMessage, context);
      const assistantContent = response || 'Sorry, I couldn\'t generate a response.';
      
      if (!user || !sessionId) {
        setMessages(prev => [...prev, { role: 'assistant', content: assistantContent }]);
      } else {
        // Save assistant response to Firebase
        const messagesRef = collection(db, 'users', user.uid, 'sessions', sessionId, 'messages');
        await addDoc(messagesRef, {
          role: 'assistant',
          content: assistantContent,
          timestamp: serverTimestamp()
        });
      }
    } catch (error) {
      const errorMsg = 'An error occurred while fetching the answer. Please check your Gemini API key.';
      if (!user || !sessionId) {
        setMessages(prev => [...prev, { role: 'assistant', content: errorMsg }]);
      } else {
         const messagesRef = collection(db, 'users', user.uid, 'sessions', sessionId, 'messages');
         await addDoc(messagesRef, {
           role: 'assistant',
           content: errorMsg,
           timestamp: serverTimestamp()
         });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full w-full max-w-4xl mx-auto rounded-3xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-bg-secondary)] shadow-2xl transition-colors duration-300">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 custom-scrollbar bg-transparent">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-[var(--color-text-muted)] gap-6">
            <div className="w-16 h-16 rounded-3xl bg-[var(--color-bg-tertiary)] border border-[var(--color-border)] flex items-center justify-center">
              <Bot className="w-8 h-8" />
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-[var(--color-text-primary)] tracking-tight">Intelligence Ready</p>
              <p className="text-sm mt-1">
                Ask anything about <strong>{documentName}</strong>
              </p>
              {!user && (
                <p className="text-xs mt-4 text-blue-500 italic">Sign in to save this chat to your history.</p>
              )}
            </div>
          </div>
        )}
        
        {messages.map((message, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex gap-4 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {message.role === 'assistant' && (
              <div className="w-8 h-8 rounded bg-gradient-to-br from-blue-600 to-indigo-600 flex-shrink-0 flex items-center justify-center font-bold text-[10px] text-white shadow-lg shadow-blue-500/20">
                D
              </div>
            )}
            
            <div className={`space-y-2 max-w-[85%] sm:max-w-[75%]`}>
              <div className={`
                px-5 py-4 rounded-2xl text-sm leading-relaxed
                ${message.role === 'user' 
                  ? 'chat-bubble-user rounded-tr-none font-medium' 
                  : 'chat-bubble-assistant rounded-tl-none prose prose-slate dark:prose-invert prose-sm max-w-none'
                }
              `}>
                {message.role === 'assistant' ? (
                  <ReactMarkdown>{message.content}</ReactMarkdown>
                ) : (
                  message.content
                )}
              </div>
              {message.timestamp && (
                <p className={`text-[9px] text-[var(--color-text-muted)] font-mono tracking-tighter uppercase px-1 ${message.role === 'user' ? 'text-right' : 'text-left'}`}>
                   {new Date(message.timestamp?.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              )}
            </div>

            {message.role === 'user' && (
              <div className="w-8 h-8 rounded bg-[var(--color-bg-tertiary)] flex-shrink-0 flex items-center justify-center font-bold text-[10px] text-[var(--color-text-secondary)] border border-[var(--color-border)]">
                {user?.displayName?.slice(0, 2).toUpperCase() || 'ME'}
              </div>
            )}
          </motion.div>
        ))}
        {isLoading && (
          <div className="flex gap-4">
            <div className="w-8 h-8 rounded bg-gradient-to-br from-blue-600 to-indigo-600 flex-shrink-0 flex items-center justify-center font-bold text-[10px] text-white animate-pulse shadow-lg shadow-blue-500/20">
              D
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-[10px] text-[var(--color-text-muted)] font-mono tracking-tighter uppercase">
                <span className="animate-pulse">Retrieving segments...</span>
                <span className="px-1.5 py-0.5 bg-[var(--color-bg-tertiary)] rounded border border-[var(--color-border)]">Context Active</span>
              </div>
              <div className="chat-bubble-assistant px-5 py-4 rounded-2xl flex items-center gap-3 border border-[var(--color-border)]">
                <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                <span className="text-xs text-[var(--color-text-secondary)] font-medium tracking-tight">Formulating response...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-6 md:p-8 bg-gradient-to-t from-[var(--color-bg-primary)] to-transparent">
        <form 
          onSubmit={handleSend}
          className="relative bg-[var(--color-bg-primary)] border border-[var(--color-border)] rounded-3xl p-3 shadow-2xl focus-within:border-blue-500 transition-all group"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={`Ask about ${documentName}...`}
            className="w-full bg-transparent border-none focus:ring-0 text-sm p-4 h-16 resize-none placeholder-[var(--color-text-muted)] text-[var(--color-text-primary)] outline-none custom-scrollbar"
            disabled={isLoading}
          />
          <div className="flex items-center justify-between px-4 pb-2">
            <div className="flex items-center gap-4 text-[var(--color-text-muted)] text-[10px] font-bold uppercase tracking-widest">
              <span className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                DocuMind AI
              </span>
              <span className="hidden sm:inline opacity-30">|</span>
              <span className="hidden sm:inline">Professional RAG</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onReset}
                className="p-2 text-[var(--color-text-muted)] hover:text-red-500 transition-colors"
                title="New Context"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="btn-primary px-6 py-2.5 text-xs flex items-center gap-2"
              >
                Send Query <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </form>
        <p className="text-center text-[9px] text-[var(--color-text-muted)] mt-5 uppercase tracking-[0.3em] font-bold">
          Powered by Gemini 1.5 Flash
        </p>
      </div>
    </div>
  );
};
