import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface DocumentUploaderProps {
  onUploadSuccess: (text: string, filename: string) => void;
}

export const DocumentUploader: React.FC<DocumentUploaderProps> = ({ onUploadSuccess }) => {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await uploadFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const uploadFile = async (file: File) => {
    setIsUploading(true);
    setError(null);
    setSuccess(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        let errorMessage = 'Upload failed';
        let errorDetails = '';
        
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          try {
            const errorData = await response.json();
            errorMessage = errorData.error || errorMessage;
            errorDetails = errorData.details || '';
          } catch (e) {
            errorMessage = `JSON Parse Error: ${response.status} ${response.statusText}`;
          }
        } else {
          // If response is not JSON, it might be an HTML error page from the server/proxy
          const text = await response.text();
          errorMessage = `Server Error: ${response.status}`;
          errorDetails = text.slice(0, 100) + (text.length > 100 ? '...' : '');
        }
        
        throw new Error(errorDetails ? `${errorMessage} - ${errorDetails}` : errorMessage);
      }

      const data = await response.json();
      setSuccess(`Successfully processed ${data.filename}`);
      onUploadSuccess(data.text, data.filename);
    } catch (err: any) {
      setError(err.message || 'An error occurred during upload');
    } finally {
      setIsUploading(false);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      await uploadFile(file);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto p-4 overflow-hidden">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative group"
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        <div 
          onClick={() => fileInputRef.current?.click()}
          className={`
            border-2 border-dashed rounded-[2.5rem] p-16 cursor-pointer
            transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]
            flex flex-col items-center justify-center gap-8
            ${isUploading 
              ? 'bg-blue-50 dark:bg-blue-900/10 border-blue-400' 
              : 'bg-[var(--color-bg-secondary)] border-[var(--color-border)] hover:border-blue-500 hover:bg-blue-50/10 dark:hover:bg-blue-900/5 shadow-sm hover:shadow-2xl hover:shadow-blue-500/10'
            }
          `}
        >
          <input 
            type="file" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".pdf,.docx,.xlsx,.xls,.txt"
          />

          <div className={`p-6 rounded-3xl ${isUploading ? 'bg-blue-600' : 'bg-[var(--color-bg-tertiary)] group-hover:bg-blue-600'} transition-all duration-500 shadow-xl shadow-blue-500/10 group-hover:scale-110`}>
            {isUploading ? (
              <Loader2 className="w-12 h-12 text-white animate-spin" />
            ) : (
              <Upload className={`w-12 h-12 ${isUploading ? 'text-white' : 'text-[var(--color-text-muted)] group-hover:text-white'} transition-colors`} />
            )}
          </div>

          <div className="text-center">
            <h3 className="text-2xl font-bold text-[var(--color-text-primary)] tracking-tight">
              {isUploading ? 'Scanning Document...' : 'Select Source Material'}
            </h3>
            <p className="text-sm text-[var(--color-text-muted)] mt-3 font-medium max-w-xs mx-auto leading-relaxed">
              Drop your PDF, DOCX, or Excel file here or click to browse local storage.
            </p>
            <div className="flex gap-3 justify-center mt-8">
              {['PDF', 'DOCX', 'XLS', 'TXT'].map(ext => (
                <span key={ext} className="text-[9px] font-black px-2.5 py-1.5 bg-[var(--color-bg-tertiary)] border border-[var(--color-border)] text-[var(--color-text-muted)] rounded-lg uppercase tracking-widest">
                  {ext}
                </span>
              ))}
            </div>
          </div>
        </div>

        <AnimatePresence>
          {(error || success) && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`mt-6 p-4 rounded-2xl flex items-center gap-3 border shadow-sm ${
                error 
                  ? 'bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-900/20 text-red-600' 
                  : 'bg-green-50 dark:bg-green-900/10 border-green-100 dark:border-green-900/20 text-green-600'
              }`}
            >
              {error ? <AlertCircle className="w-5 h-5 flex-shrink-0" /> : <CheckCircle2 className="w-5 h-5 flex-shrink-0" />}
              <span className="text-sm font-bold tracking-tight">{error || success}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
