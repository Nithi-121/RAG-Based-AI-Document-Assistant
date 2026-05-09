import express, { Request } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { createRequire } from 'module';
import * as xlsx from 'xlsx';
import cors from 'cors';
import mammoth from 'mammoth';

const require = createRequire(import.meta.url);
let pdf: any;
try {
  const pdfImport = require('pdf-parse');
  pdf = typeof pdfImport === 'function' ? pdfImport : pdfImport.default;
  if (!pdf && pdfImport.default) pdf = pdfImport.default;
} catch (e) {
  console.error('[API] Failed to require pdf-parse:', e);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Memory storage is safer and faster in this environment
  const storage = multer.memoryStorage();
  const upload = multer({ 
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
  });

  app.use(cors());
  app.use(express.json());

  // Simple logging middleware
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
  });

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.post('/api/upload', (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        return res.status(400).json({ error: `Multer error: ${err.message}` });
      } else if (err) {
        return res.status(500).json({ error: `Upload error: ${err.message}` });
      }
      next();
    });
  }, async (req: any, res) => {
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ error: 'No file uploaded. Please ensure the form field name is "file".' });
      }

      console.log(`[API] Processing file: ${file.originalname}, size: ${file.size}, mimetype: ${file.mimetype}`);

      const fileExtension = path.extname(file.originalname).toLowerCase();
      let textContent = '';

      if (fileExtension === '.pdf') {
        try {
          console.log(`[API] Attempting PDF extraction for: ${file.originalname}`);
          
          if (typeof pdf !== 'function') {
            console.error('[API] PDF parser is not a function. pdfImport type:', typeof pdf);
            throw new Error('PDF parsing engine is not correctly initialized on the server. Please check server logs.');
          }
          
          const data = await pdf(file.buffer);
          textContent = data.text;
          
          if (!textContent || textContent.trim().length === 0) {
            console.warn('[API] PDF extracted text is empty');
            return res.status(422).json({ 
              error: 'The PDF appears to be empty or contains only images/scans (OCR required).',
              details: 'If this is a scanned document, DocuMind currently requires a version with selectable text. Try converting it to text-accessible PDF first.',
              code: 'EMPTY_TEXT_OR_SCANNED'
            });
          }
          
          console.log(`[API] PDF extraction successful: ${textContent.length} chars`);
        } catch (pdfError: any) {
          console.error('[API] PDF Parse Error:', pdfError);
          let errorMessage = 'Failed to parse the PDF document.';
          let details = pdfError.message || 'Unknown error';
          
          if (details.includes('password') || details.includes('encrypted')) {
            errorMessage = 'This PDF is password-protected or encrypted.';
            details = 'Please remove the password protection before uploading.';
          } else if (details.includes('format')) {
            errorMessage = 'The file format is invalid or corrupted.';
            details = 'Ensure the file is a valid PDF and not a renamed file of another type.';
          }

          return res.status(422).json({ 
            error: errorMessage,
            details: details,
            code: 'PARSE_FAILURE'
          });
        }
      } else if (fileExtension === '.docx') {
        try {
          const result = await mammoth.extractRawText({ buffer: file.buffer });
          textContent = result.value;
        } catch (docxError: any) {
          console.error('DOCX Parse Error:', docxError);
          return res.status(422).json({ error: `Failed to parse DOCX: ${docxError.message}` });
        }
      } else if (fileExtension === '.xlsx' || fileExtension === '.xls') {
        try {
          const workbook = xlsx.read(file.buffer, { type: 'buffer' });
          const sheetNames = workbook.SheetNames;
          let sheetTexts: string[] = [];
          sheetNames.forEach((sheetName) => {
            const worksheet = workbook.Sheets[sheetName];
            sheetTexts.push(xlsx.utils.sheet_to_txt(worksheet));
          });
          textContent = sheetTexts.join('\n');
        } catch (xlsxError: any) {
          console.error('XLSX Parse Error:', xlsxError);
          return res.status(422).json({ error: `Failed to parse Excel: ${xlsxError.message}` });
        }
      } else if (fileExtension === '.txt') {
        textContent = file.buffer.toString('utf-8');
      } else {
        return res.status(400).json({ error: `Unsupported file format: ${fileExtension}` });
      }

      if (!textContent || textContent.trim().length === 0) {
        console.warn('Extraction resulted in empty text');
        return res.status(422).json({ 
          error: 'No readable text extracted. This document might be image-only (OCR required) or empty.' 
        });
      }

      console.log(`Successfully extracted ${textContent.length} characters`);

      res.json({ 
        text: textContent,
        filename: file.originalname,
        size: textContent.length
      });
    } catch (error: any) {
      console.error('Extraction error:', error);
      res.status(500).json({ error: error.message || 'Internal server error during extraction' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Global error handler
  app.use((err: any, req: any, res: any, next: any) => {
    console.error('Unhandled Error:', err);
    if (res.headersSent) {
      return next(err);
    }
    res.status(err.status || 500).json({ 
      error: err.message || 'An unexpected error occurred on the server' 
    });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Error starting server:', err);
});
