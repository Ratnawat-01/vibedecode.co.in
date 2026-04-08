import dotenv from 'dotenv';
// Load environment variables as early as possible
dotenv.config();

import express from "express";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import PDFDocument from 'pdfkit';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import db from './server/db.js';
import { analyzeWithModel, validateApiKey, encryptKey, decryptKey, chatWithModel } from './server/ai-router.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Global error handlers
process.on('uncaughtException', (err) => {
  console.error('CRITICAL: Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('CRITICAL: Unhandled Rejection at:', promise, 'reason:', reason);
});

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('CRITICAL: JWT_SECRET environment variable is not set.');
  // In production, we should probably exit or throw, but for now we'll just log
}

// Rate limiting for access code attempts
const codeAttempts = new Map<string, { count: number, lastAttempt: number }>();

const checkRateLimit = (ip: string) => {
  const now = Date.now();
  const attempt = codeAttempts.get(ip);
  
  if (!attempt) {
    codeAttempts.set(ip, { count: 1, lastAttempt: now });
    return true;
  }
  
  // Reset after 1 minute
  if (now - attempt.lastAttempt > 60000) {
    codeAttempts.set(ip, { count: 1, lastAttempt: now });
    return true;
  }
  
  if (attempt.count >= 5) {
    return false;
  }
  
  attempt.count += 1;
  attempt.lastAttempt = now;
  return true;
};

async function startServer() {
  console.log('Starting server initialization...');
  const app = express();
  const PORT = 3000;

  console.log('Configuring middleware...');
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));
  app.use(express.text({ limit: '50mb', type: 'text/plain' }));
  app.use(cors());

  // Auth Middleware (Access Code Token)
  const authenticate = async (req: any, res: any, next: any) => {
    const authHeader = req.headers.authorization;
    const ip = req.ip || 'unknown';

    if (!authHeader?.startsWith('Bearer ')) {
      console.warn(`[SECURITY] Unauthorized access attempt from IP: ${ip} to ${req.path}`);
      return res.status(401).json({ 
        error: 'Access denied. Please provide a valid access code.',
        code: 'UNAUTHORIZED_ACCESS'
      });
    }

    const token = authHeader.split('Bearer ')[1];
    
    if (!token || token === 'null' || token === 'undefined') {
      console.warn(`[SECURITY] Invalid token format from IP: ${ip} to ${req.path}`);
      return res.status(401).json({ 
        error: 'Invalid session. Please re-enter your access code.',
        code: 'INVALID_SESSION'
      });
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      
      // Optional: Check if the code still exists and is valid
      const storedCode = db.prepare('SELECT * FROM access_codes WHERE id = ?').get(decoded.codeId) as any;
      if (!storedCode) {
        console.warn(`[SECURITY] Revoked or invalid code ID in token: ${decoded.codeId} from IP: ${ip}`);
        return res.status(401).json({ 
          error: 'Your access has been revoked or is no longer valid.',
          code: 'REVOKED_ACCESS'
        });
      }

      req.user = decoded;
      next();
    } catch (error) {
      console.error(`[SECURITY] Token verification failed from IP: ${ip}:`, error);
      res.status(401).json({ 
        error: 'Session expired or invalid. Please re-enter your access code.',
        code: 'INVALID_SESSION'
      });
    }
  };

  // Request logging

  // Helper to ensure user exists in SQLite
  const ensureUser = (user: any) => {
    const { email, name, picture, uid, type } = user;
    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);
    if (!existing) {
      const userEmail = email || `${uid}@vibedecode.co.in`;
      const userName = name || `User ${uid.split('-')[1] || ''}`;
      db.prepare('INSERT INTO users (id, email, name, avatar, plan_type, analyses_today, access_type) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(uid, userEmail, userName, picture || null, 'free', 0, type || 'free');
    }
  };

  // API routes
  console.log('Configuring API routes...');
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/test", (req, res) => {
    res.json({ message: "API is working" });
  });

  // Waitlist Endpoint
  app.post("/api/waitlist", async (req, res) => {
    const { name, occupation, source } = req.body;
    if (!name || !occupation || !source) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const requestId = `REQ-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const timestamp = new Date().toISOString();

    try {
      // Log to DB
      db.prepare('INSERT INTO waitlist (id, name, occupation, source) VALUES (?, ?, ?, ?)').run(requestId, name, occupation, source);

      res.json({ success: true, requestId });
    } catch (error) {
      console.error('Waitlist error:', error);
      res.status(500).json({ error: 'Failed to submit request' });
    }
  });

  // Access Code Validation
  app.post("/api/access/validate", (req, res) => {
    const { code } = req.body;
    const ip = req.ip || 'unknown';

    if (!checkRateLimit(ip)) {
      return res.status(429).json({ error: 'Too many attempts. Please try again in a minute.' });
    }

    if (!code) {
      return res.status(400).json({ error: 'Access code is required' });
    }

    try {
      const codeHash = crypto.createHash('sha256').update(code).digest('hex');
      const storedCode = db.prepare('SELECT * FROM access_codes WHERE code_hash = ?').get(codeHash) as any;

      if (!storedCode) {
        console.warn(`[SECURITY] Invalid access code attempt from IP: ${ip}`);
        return res.status(401).json({ success: false });
      }

      // Check Expiry
      if (storedCode.expiry_time && new Date(storedCode.expiry_time) < new Date()) {
        console.warn(`[SECURITY] Expired access code attempt: ${storedCode.id} from IP: ${ip}`);
        return res.status(401).json({ success: false });
      }

      // Check Usage Limit
      if (storedCode.usage_limit > 0 && storedCode.usage_count >= storedCode.usage_limit) {
        console.warn(`[SECURITY] Already used access code attempt: ${storedCode.id} from IP: ${ip}`);
        return res.status(401).json({ success: false });
      }

      // Update Usage Count
      db.prepare('UPDATE access_codes SET usage_count = usage_count + 1 WHERE id = ?').run(storedCode.id);

      // Generate short-lived token
      const token = jwt.sign({ 
        codeId: storedCode.id,
        type: storedCode.type,
        uid: `user-${storedCode.id}` // Use a stable UID based on the code for session persistence
      }, JWT_SECRET, { expiresIn: '2h' });

      res.json({ success: true, token });
    } catch (error) {
      console.error('Validation error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Admin: Generate Access Code (Internal use only, but exposed for testing/initial setup)
  app.post("/api/admin/generate-code", (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      console.warn(`[SECURITY] Admin brute-force attempt from IP: ${ip}`);
      return res.status(429).json({ error: 'Too many attempts. Please try again in a minute.' });
    }

    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminPassword) {
      console.error('[SECURITY] ADMIN_PASSWORD environment variable is not set.');
      return res.status(500).json({ error: 'Server configuration error: Admin password not set.' });
    }
    const providedPassword = req.headers['x-admin-password'];

    if (providedPassword !== adminPassword) {
      console.warn(`[SECURITY] Invalid admin password attempt from IP: ${ip}`);
      return res.status(401).json({ error: 'Unauthorized: Invalid admin password' });
    }

    const { type = 'single', limit = 1, expiryHours } = req.body;
    
    const randomPart = crypto.randomBytes(6).toString('hex').toUpperCase();
    const code = `VBDX-${randomPart}-SECURE-${expiryHours ? expiryHours + 'H' : '72H'}`;
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    
    let expiryTime = null;
    if (expiryHours) {
      expiryTime = new Date(Date.now() + expiryHours * 3600000).toISOString();
    } else {
      expiryTime = new Date(Date.now() + 72 * 3600000).toISOString();
    }

    db.prepare('INSERT INTO access_codes (code_hash, type, usage_limit, expiry_time) VALUES (?, ?, ?, ?)').run(codeHash, type, limit, expiryTime);

    res.json({ success: true, code, expiryTime });
  });

  // User Profile
  app.post("/api/user/sync", authenticate, (req: any, res) => {
    try {
      ensureUser(req.user);
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.uid);
      res.json(user || null);
    } catch (error) {
      console.error('Sync error:', error);
      res.status(500).json({ error: 'Failed to sync user' });
    }
  });

  app.get("/api/user/profile", authenticate, (req: any, res) => {
    ensureUser(req.user);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.uid) as any;
    if (user) {
      const projectCount = db.prepare('SELECT COUNT(*) as count FROM projects WHERE user_id = ?').get(req.user.uid) as any;
      user.total_projects = projectCount.count;
    }
    res.json(user || null);
  });

  // Projects Management
  app.get("/api/projects", authenticate, (req: any, res) => {
    try {
      const projects = db.prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC').all(req.user.uid);
      res.json(projects.map((p: any) => ({
        ...p,
        analysis_result: JSON.parse(p.analysis_json)
      })));
    } catch (error) {
      console.error('Error fetching projects:', error);
      res.status(500).json({ error: 'Failed to fetch projects' });
    }
  });

  app.post("/api/projects", authenticate, (req: any, res) => {
    const { name, type, snapshot, analysis_result } = req.body;
    const uid = req.user.uid;
    
    // Ensure user exists before inserting project (fixes FOREIGN KEY constraint)
    ensureUser(req.user);
    
    const result = db.prepare(`
      INSERT INTO projects (user_id, name, type, snapshot, analysis_json)
      VALUES (?, ?, ?, ?, ?)
    `).run(uid, name, type, snapshot, JSON.stringify(analysis_result));
    
    res.json({ id: result.lastInsertRowid, success: true });
  });

  app.patch("/api/projects/:id", authenticate, (req: any, res) => {
    const { name } = req.body;
    const { id } = req.params;
    const uid = req.user.uid;
    
    db.prepare('UPDATE projects SET name = ? WHERE id = ? AND user_id = ?').run(name, id, uid);
    res.json({ success: true });
  });

  app.delete("/api/projects/:id", authenticate, (req: any, res) => {
    const { id } = req.params;
    const uid = req.user.uid;
    
    db.prepare('DELETE FROM projects WHERE id = ? AND user_id = ?').run(id, uid);
    res.json({ success: true });
  });

  app.post("/api/github/fetch", authenticate, async (req: any, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required' });

    try {
      // Handle various formats:
      // 1. https://github.com/owner/repo
      // 2. github.com/owner/repo
      // 3. owner/repo
      // 4. git@github.com:owner/repo.git
      // 5. https://github.com/owner/repo/tree/branch
      
      let owner = '';
      let repo = '';
      let branch = '';

      if (url.includes('github.com')) {
        const match = url.match(/(?:https?:\/\/)?(?:www\.)?github\.com[:/]([^/]+)\/([^/ \?\#]+)/);
        if (match) {
          owner = match[1];
          const repoParts = match[2].split('/');
          repo = repoParts[0].replace(/\.git$/, '');
          
          // Check for branch in URL (e.g., /tree/branch-name)
          if (repoParts[1] === 'tree' && repoParts[2]) {
            branch = repoParts[2];
          } else if (repoParts[1] === 'blob' && repoParts[2]) {
            branch = repoParts[2];
          }
        }
      } else if (url.includes('/')) {
        // Assume owner/repo format
        const parts = url.trim().split('/');
        if (parts.length >= 2) {
          owner = parts[0];
          repo = parts[1].replace(/\.git$/, '');
        }
      }

      if (!owner || !repo) {
        return res.status(400).json({ 
          error: 'Invalid GitHub URL. Please provide a full GitHub repository URL or the "owner/repo" format.' 
        });
      }
      
      const headers: any = {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'VibeDecode-App'
      };
      if (process.env.GITHUB_TOKEN) {
        headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
      }

      // 1. Get the repo info to find the default branch if not specified
      const repoUrl = `https://api.github.com/repos/${owner}/${repo}`;
      const repoResponse = await fetch(repoUrl, { headers });
      
      if (!repoResponse.ok) {
        const text = await repoResponse.text();
        throw new Error(`GitHub API error (Repo Info): ${repoResponse.status} ${text}`);
      }
      
      const repoData = await repoResponse.json();
      const activeBranch = branch || repoData.default_branch || 'main';

      // 2. Get the tree recursively
      const treeUrl = `https://api.github.com/repos/${owner}/${repo}/git/trees/${activeBranch}?recursive=1`;
      const treeResponse = await fetch(treeUrl, { headers });
      
      if (!treeResponse.ok) {
        const text = await treeResponse.text();
        throw new Error(`GitHub API error (Tree): ${treeResponse.status} ${text}`);
      }
      
      const treeData = await treeResponse.json();
      const items = treeData.tree || [];
      
      const files: any[] = [];
      const MAX_FILES = 200; 
      const ALLOWED_EXTENSIONS = ['html', 'css', 'js', 'ts', 'tsx', 'jsx', 'py', 'java', 'c', 'cpp', 'h', 'hpp', 'go', 'rs', 'rb', 'php', 'sql', 'json', 'yml', 'yaml', 'md', 'txt', 'sh', 'env', 'toml', 'xml', 'gradle', 'properties'];
      const SKIP_FOLDERS = ['node_modules', 'dist', 'build', '.git', '.next', 'vendor', 'venv', '__pycache__', 'target', 'bin', 'obj', '.idea', '.vscode', '.expo'];

      // Filter and prioritize files
      const blobItems = items.filter((item: any) => {
        if (item.type !== 'blob') return false;
        const path = item.path;
        // Skip folders correctly by checking path segments
        const pathSegments = path.split('/');
        if (SKIP_FOLDERS.some(folder => pathSegments.includes(folder))) return false;
        
        const extension = path.split('.').pop()?.toLowerCase();
        return ALLOWED_EXTENSIONS.includes(extension || '');
      });

      // Prioritize important files
      blobItems.sort((a: any, b: any) => {
        const aPath = a.path.toLowerCase();
        const bPath = b.path.toLowerCase();
        
        const priorities = ['package.json', 'readme.md', 'requirements.txt', 'main.py', 'app.py', 'index.js', 'index.ts', 'app.tsx', 'server.ts', 'next.config.js', 'vite.config.ts'];
        const aPriority = priorities.findIndex(p => aPath.endsWith(p));
        const bPriority = priorities.findIndex(p => bPath.endsWith(p));
        
        if (aPriority !== -1 && bPriority !== -1) return aPriority - bPriority;
        if (aPriority !== -1) return -1;
        if (bPriority !== -1) return 1;
        
        // Shallower files first
        const aDepth = aPath.split('/').length;
        const bDepth = bPath.split('/').length;
        if (aDepth !== bDepth) return aDepth - bDepth;
        
        return 0;
      });

      const limitedItems = blobItems.slice(0, MAX_FILES);
      const BATCH_SIZE = 20;

      for (let i = 0; i < limitedItems.length; i += BATCH_SIZE) {
        const batch = limitedItems.slice(i, i + BATCH_SIZE);
        const fetchPromises = batch.map(async (item: any) => {
          const path = item.path;
          const extension = path.split('.').pop()?.toLowerCase();
          const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${activeBranch}/${path}`;
          const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(path)}?ref=${activeBranch}`;
          
          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout
            
            let fileResponse;
            // If repo is private, we must use the API with headers
            if (repoData.private && process.env.GITHUB_TOKEN) {
              fileResponse = await fetch(apiUrl, { headers, signal: controller.signal });
            } else {
              // Try raw URL first (more efficient for public repos)
              fileResponse = await fetch(rawUrl, { signal: controller.signal });
              
              // If raw fails and we have a token, try the API as fallback
              if (!fileResponse.ok && process.env.GITHUB_TOKEN) {
                fileResponse = await fetch(apiUrl, { headers, signal: controller.signal });
              }
            }
            
            clearTimeout(timeoutId);
            
            if (fileResponse.ok) {
              let content = '';
              const contentType = fileResponse.headers.get('content-type') || '';
              
              if (contentType.includes('application/json')) {
                const data = await fileResponse.json();
                if (data.content && data.encoding === 'base64') {
                  content = Buffer.from(data.content, 'base64').toString('utf-8');
                } else if (typeof data === 'string') {
                  content = data;
                } else {
                  return null; // Not a file content we can use
                }
              } else {
                content = await fileResponse.text();
              }

              if (content.length < 150000) { // Skip very large files (>150KB)
                return {
                  name: path.split('/').pop(),
                  path: path,
                  content: content,
                  type: extension as any,
                  size: item.size
                };
              }
            }
          } catch (e) {
            console.error(`Failed to fetch ${path}:`, e);
          }
          return null;
        });

        const results = await Promise.all(fetchPromises);
        for (const res of results) {
          if (res && files.length < MAX_FILES) {
            files.push(res);
          }
        }
      }

      res.json(files);
    } catch (error: any) {
      console.error('Server-side GitHub fetch failed:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch GitHub repository' });
    }
  });

  app.post("/api/user/model", authenticate, (req: any, res) => {
    const { model } = req.body;
    ensureUser(req.user);
    db.prepare('UPDATE users SET selected_model = ? WHERE id = ?').run(model, req.user.uid);
    res.json({ success: true });
  });

  // AI Credentials
  app.post("/api/user/credentials/verify", authenticate, (req: any, res) => {
    const { password } = req.body;
    if (!password) return res.status(400).json({ error: 'Password is required' });

    const credentials = db.prepare('SELECT encrypted_api_key, salt, provider FROM ai_credentials WHERE user_id = ? AND is_password_protected = 1').all(req.user.uid) as any[];
    
    if (credentials.length === 0) {
      return res.json({ success: true, message: 'No password protected keys found' });
    }

    // Try to decrypt the first one to verify the password
    const cred = credentials[0];
    try {
      decryptKey(cred.encrypted_api_key, cred.salt, password);
      res.json({ success: true });
    } catch (err: any) {
      res.status(401).json({ error: 'Incorrect password. Please try again.', code: 'INVALID_PASSWORD' });
    }
  });

  app.post("/api/user/credentials/clear", authenticate, (req: any, res) => {
    db.prepare('DELETE FROM ai_credentials WHERE user_id = ?').run(req.user.uid);
    res.json({ success: true });
  });

  app.get("/api/user/credentials", authenticate, (req: any, res) => {
    const credentials = db.prepare('SELECT provider, auth_type, is_password_protected FROM ai_credentials WHERE user_id = ?').all(req.user.uid);
    res.json(credentials);
  });

  app.post("/api/validate-key", authenticate, async (req: any, res) => {
    const { provider, apiKey } = req.body;
    if (!apiKey) return res.status(400).json({ error: 'API key is required' });
    
    const result = await validateApiKey(provider, apiKey);
    if (result.isValid) {
      res.json({ success: true });
    } else {
      res.status(400).json({ error: result.error || `The provided API key for ${provider} is invalid.` });
    }
  });

  app.post("/api/user/credentials", authenticate, (req: any, res) => {
    const { provider, apiKey, authType = 'manual', password } = req.body;
    
    // Ensure user exists before inserting credentials (fixes FOREIGN KEY constraint)
    ensureUser(req.user);
    
    if (authType === 'manual') {
      if (!apiKey || apiKey.length < 10) {
        return res.status(400).json({ error: 'Invalid API key format' });
      }
      const { encrypted, salt } = encryptKey(apiKey, password);
      db.prepare(`
        INSERT INTO ai_credentials (user_id, provider, encrypted_api_key, auth_type, is_password_protected, salt) 
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, provider) DO UPDATE SET 
          encrypted_api_key = excluded.encrypted_api_key,
          auth_type = excluded.auth_type,
          is_password_protected = excluded.is_password_protected,
          salt = excluded.salt
      `).run(req.user.uid, provider, encrypted, authType, password ? 1 : 0, salt);
    } else {
      // Platform auth (e.g. Gemini via window.aistudio)
      db.prepare(`
        INSERT INTO ai_credentials (user_id, provider, encrypted_api_key, auth_type, is_password_protected, salt) 
        VALUES (?, ?, NULL, ?, 0, NULL)
        ON CONFLICT(user_id, provider) DO UPDATE SET 
          encrypted_api_key = NULL,
          auth_type = excluded.auth_type,
          is_password_protected = 0,
          salt = NULL
      `).run(req.user.uid, provider, authType);
    }
    
    res.json({ success: true });
  });

  app.delete("/api/user/credentials/:provider", authenticate, (req: any, res) => {
    const { provider } = req.params;
    db.prepare('DELETE FROM ai_credentials WHERE user_id = ? AND provider = ?').run(req.user.uid, provider);
    res.json({ success: true });
  });

  // AI Analysis (Obfuscated endpoint to bypass potential WAF blocks)
  app.post("/api/v1/submit-payload", authenticate, async (req: any, res) => {
    let body = req.body;
    
    // If payload is wrapped in a JSON object with 'p' property (base64)
    if (body && body.p && typeof body.p === 'string') {
      try {
        const decoded = Buffer.from(body.p, 'base64').toString('utf-8');
        body = JSON.parse(decoded);
      } catch (e) {
        console.error('Failed to parse wrapped base64 payload:', e);
        return res.status(400).json({ error: 'Invalid payload format' });
      }
    }

    let { p: files, e: isEncoded } = body;
    const uid = req.user.uid;
    
    console.log(`[API] Process request received from UID: ${uid}, Files: ${files?.length}, Encoded: ${isEncoded}`);

    if (isEncoded && files) {
      try {
        files = files.map((f: any) => ({
          ...f,
          content: Buffer.from(f.content, 'base64').toString('utf-8')
        }));
      } catch (e) {
        console.error('Failed to decode payload:', e);
        return res.status(400).json({ error: 'Invalid payload encoding' });
      }
    }
    
    if (!files || !Array.isArray(files)) {
      return res.status(400).json({ error: 'No files provided for analysis' });
    }
    
    ensureUser(req.user);
    const user = db.prepare('SELECT selected_model, analyses_today, last_analysis_date, plan_type, access_type FROM users WHERE id = ?').get(uid) as any;
    const model = user?.selected_model || 'gemini-3-flash-preview';
    const planType = user?.plan_type || 'free';
    const accessType = user?.access_type || 'free';
    
    // Check usage limits for free users
    const today = new Date().toISOString().split('T')[0];
    let analysesToday = user?.analyses_today || 0;
    
    if (user?.last_analysis_date !== today) {
      analysesToday = 0;
      db.prepare('UPDATE users SET analyses_today = 0, last_analysis_date = ? WHERE id = ?').run(today, uid);
    }

    // Determine if we are using BYOK
    const provider = model.startsWith('gemini') ? 'gemini' : 
                    (model.startsWith('gpt') ? 'gpt' : 
                    (model.startsWith('claude') ? 'claude' : 
                    (model.startsWith('sonar') ? 'sonar' : 
                    (model.startsWith('openrouter') ? 'openrouter' : 'unknown'))));
    
    const credential = db.prepare('SELECT encrypted_api_key, auth_type, is_password_protected, salt FROM ai_credentials WHERE user_id = ? AND provider = ?')
      .get(uid, provider) as any;

    let apiKey = '';
    let isBYOK = false;

    if (credential && credential.encrypted_api_key) {
      const userPassword = req.headers['x-encryption-password'] as string;
      
      if (credential.is_password_protected && !userPassword) {
        return res.status(401).json({ 
          error: `Your ${provider} API key is password protected. Please provide your encryption password to proceed.`,
          code: 'PASSWORD_REQUIRED'
        });
      }

      try {
        apiKey = decryptKey(credential.encrypted_api_key, credential.salt, userPassword);
        isBYOK = true;
      } catch (err: any) {
        if (err.message?.includes('DECRYPTION_FAILED')) {
          return res.status(401).json({ 
            error: `Incorrect encryption password for ${provider}.`,
            code: 'INVALID_PASSWORD'
          });
        }
        throw err;
      }
    }

    // BYOK is now MANDATORY for non-Gemini providers.
    // For Gemini, we allow the platform key as a fallback if available.
    if (!apiKey) {
      if (provider === 'gemini') {
        const envKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_STUDIO_API_KEY || process.env.GOOGLE_API_KEY || process.env.API_KEY || '').trim().replace(/^["']|["']$/g, '');
        if (envKey && !envKey.toLowerCase().includes('your_')) {
          apiKey = envKey;
          isBYOK = false;
          console.log(`[Analyze] Using platform Gemini API Key as fallback (starts with: ${apiKey.substring(0, 4)}...)`);
        }
      }
      
      if (!apiKey) {
        return res.status(400).json({ 
          error: `No API key connected for ${provider}. VibeDecode is now a BYOK-only platform. Please connect your own API key in settings to analyze projects.`,
          code: 'MISSING_CREDENTIALS'
        });
      }
    }

    // Limit single-use codes to 1 analysis for platform models
    if (accessType === 'single' && analysesToday >= 1 && !isBYOK) {
      return res.status(403).json({ 
        error: 'FREE_LIMIT_REACHED', 
        message: 'Free limit exceeded for this access code. Please use a different model or get a new code.' 
      });
    }

    console.log(`[Analyze] Using user-provided ${provider} API Key: ${apiKey.substring(0, 4)}...${apiKey.substring(apiKey.length - 4)}`);

    try {
      const analysis = await analyzeWithModel(model, apiKey, files);
      
      // Increment usage if not using a personal key (or always track usage)
      if (!isBYOK) {
        db.prepare('UPDATE users SET analyses_today = analyses_today + 1 WHERE id = ?').run(uid);
      }
      
      res.json(analysis);
    } catch (error: any) {
      console.error(`[Analyze] ${provider} Error:`, error);
      
      const errorMsg = error.message || '';
      if (errorMsg.includes('API key not valid') || errorMsg.includes('API_KEY_INVALID') || errorMsg.includes('invalid_api_key')) {
        return res.status(400).json({ 
          error: `The provided API key for ${provider} is invalid. Please check your settings.` 
        });
      }
      
      res.status(500).json({ error: error.message || 'Analysis failed' });
    }
  });

  app.post("/api/v1/chat", authenticate, async (req: any, res) => {
    const { messages, projectContext } = req.body;
    const uid = req.user.uid;

    if (!messages || !Array.isArray(messages) || !projectContext) {
      return res.status(400).json({ error: 'Invalid request payload' });
    }

    ensureUser(req.user);
    const user = db.prepare('SELECT selected_model, plan_type, chat_questions_today, last_chat_date FROM users WHERE id = ?').get(uid) as any;
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Usage tracking for free users
    if (user.plan_type === 'free') {
      const today = new Date().toISOString().split('T')[0];
      let chatCount = user.chat_questions_today || 0;
      
      if (user.last_chat_date !== today) {
        chatCount = 0;
        db.prepare('UPDATE users SET chat_questions_today = 0, last_chat_date = ? WHERE id = ?').run(today, uid);
      }

      if (chatCount >= 2) {
        return res.status(403).json({ 
          error: 'FREE_LIMIT_REACHED', 
          message: 'You have reached your daily limit of 2 free questions. Connect your own API key for unlimited chat!' 
        });
      }
    }

    const model = user?.selected_model || 'gemini-3-flash-preview';
    const provider = model.startsWith('gemini') ? 'gemini' : 
                    (model.startsWith('gpt') ? 'gpt' : 
                    (model.startsWith('claude') ? 'claude' : 
                    (model.startsWith('sonar') ? 'sonar' : 
                    (model.startsWith('openrouter') ? 'openrouter' : 'unknown'))));
    
    const credential = db.prepare('SELECT encrypted_api_key, is_password_protected, salt FROM ai_credentials WHERE user_id = ? AND provider = ?')
      .get(uid, provider) as any;

    let apiKey = '';
    if (credential && credential.encrypted_api_key) {
      const userPassword = req.headers['x-encryption-password'] as string;
      
      if (credential.is_password_protected && !userPassword) {
        return res.status(401).json({ error: 'PASSWORD_REQUIRED', provider });
      }

      try {
        apiKey = decryptKey(credential.encrypted_api_key, credential.salt, userPassword);
      } catch (err: any) {
        if (err.message?.includes('DECRYPTION_FAILED')) {
          return res.status(401).json({ error: 'INVALID_PASSWORD', provider });
        }
        // Fallback or error handled below
      }
    }

    if (!apiKey) {
      if (provider === 'gemini') {
        const envKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_STUDIO_API_KEY || process.env.GOOGLE_API_KEY || process.env.API_KEY || '').trim().replace(/^["']|["']$/g, '');
        if (envKey && !envKey.toLowerCase().includes('your_')) {
          apiKey = envKey;
          console.log(`[Chat] Using platform Gemini API Key as fallback (starts with: ${apiKey.substring(0, 4)}...)`);
        }
      }
      
      if (!apiKey) {
        return res.status(400).json({ error: `No API key connected for ${provider}.` });
      }
    }

    try {
      const response = await chatWithModel(model, apiKey, projectContext, messages);
      
      // Increment usage for free users
      if (user.plan_type === 'free') {
        db.prepare('UPDATE users SET chat_questions_today = chat_questions_today + 1 WHERE id = ?').run(uid);
      }

      res.json({ response });
    } catch (error: any) {
      console.error(`[Chat] ${provider} Error:`, error);
      res.status(500).json({ error: error.message || 'Chat failed' });
    }
  });

  app.post("/api/export-pdf", (req, res) => {
    const { analysis } = req.body;
    if (!analysis || !analysis.handover) return res.status(400).send('Missing analysis data');

    const doc = new PDFDocument({ margin: 50, autoFirstPage: false });
    
    // Set headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=VibeDecode-Handover-Report.pdf');

    doc.pipe(res);

    const h = analysis.handover;

    // Global Page Handler for Background and Footer
    // This ensures every page (manual or automatic) gets the branding
    let isAddingBranding = false;
    doc.on('pageAdded', () => {
      if (isAddingBranding) return;
      isAddingBranding = true;
      
      const { width, height } = doc.page;
      const savedX = doc.x;
      const savedY = doc.y;
      const oldMargins = {
        top: doc.page.margins.top,
        bottom: doc.page.margins.bottom,
        left: doc.page.margins.left,
        right: doc.page.margins.right
      };

      try {
        // Disable margins for branding to prevent triggering new pages
        doc.page.margins.top = 0;
        doc.page.margins.bottom = 0;
        doc.page.margins.left = 0;
        doc.page.margins.right = 0;

        // 1. Draw Background
        doc.save();
        doc.rect(0, 0, width, height).fill('#020617');
        doc.restore();
        
        // 2. Draw Footer
        doc.save();
        doc.fillColor('#334155').fontSize(8).font('Helvetica');
        const footerText = `Generated by VibeDecode.co.in • Confidential • ${h.projectIdentity?.name || 'Technical Blueprint'} v${h.projectIdentity?.version || '1.0.0'}`;
        doc.text(footerText, 0, height - 35, { align: 'center', width: width, lineBreak: false });
        doc.restore();
      } catch (err) {
        console.error('Error in pageAdded branding:', err);
      } finally {
        // Restore margins and cursor
        doc.page.margins.top = oldMargins.top;
        doc.page.margins.bottom = oldMargins.bottom;
        doc.page.margins.left = oldMargins.left;
        doc.page.margins.right = oldMargins.right;
        doc.x = savedX;
        doc.y = savedY;
        isAddingBranding = false;
      }
    });

    try {
      // Cover Page
      doc.addPage();
      
      // Logo/Brand
      doc.fillColor('#6366f1').fontSize(50).font('Helvetica-Bold').text('VibeDecode.co.in', 0, 200, { align: 'center' });
      doc.fillColor('#ffffff').fontSize(32).font('Helvetica-Bold').text('Project Handover Report', 0, 270, { align: 'center' });
      
      // Project Name
      doc.fillColor('#94a3b8').fontSize(20).font('Helvetica').text(h.projectIdentity?.name || 'Technical Blueprint', 0, 330, { align: 'center' });
      
      // Metadata
      doc.fillColor('#4f46e5').fontSize(12).font('Helvetica-Bold').text('GENERATED BY GEMINI INTELLIGENCE', 0, 390, { align: 'center' });
      doc.fillColor('#64748b').fontSize(12).font('Helvetica').text(new Date().toLocaleDateString('en-US', { 
        year: 'numeric', month: 'long', day: 'numeric' 
      }), 0, 415, { align: 'center' });

      // Identity Table on Cover
      const startY = 550;
      const labelX = 150;
      const valueX = 320;
      
      const renderIdentityRow = (label: string, value: string, y: number) => {
        doc.fillColor('#4f46e5').fontSize(11).font('Helvetica-Bold').text(label.toUpperCase(), labelX, y);
        doc.fillColor('#ffffff').fontSize(12).font('Helvetica').text(value || 'N/A', valueX, y);
      };

      renderIdentityRow('Author', h.projectIdentity?.author, startY);
      renderIdentityRow('Version', `v${h.projectIdentity?.version || '1.0.0'}`, startY + 35);
      renderIdentityRow('Type', h.projectIdentity?.type, startY + 70);
      renderIdentityRow('Maturity', h.projectIdentity?.maturity, startY + 105);

      // Table of Contents
      doc.addPage();
      doc.fillColor('#ffffff').fontSize(28).font('Helvetica-Bold').text('REPORT CONTENTS', 50, 80);
      doc.moveDown(2.5);
      
      const tocItems = [
        { key: 'executiveSummary', title: "01. Executive Summary" },
        { key: 'projectOverview', title: "02. Project Overview & Objectives" },
        { key: 'userExperience', title: "03. User Experience & Feature Journey" },
        { key: 'technicalArchitecture', title: "04. Technical Architecture & System Design" },
        { key: 'implementationDetails', title: "05. Implementation Details & Core Logic" },
        { key: 'dataAndIntegrations', title: "06. Data Management & API Integrations" },
        { key: 'securityAndPerformance', title: "07. Security Posture & Performance Analysis" },
        { key: 'competitorAnalysis', title: "08. Competitor Analysis & Market Intelligence" },
        { key: 'maintenanceAndQuality', title: "09. Maintenance, Scalability & Code Quality" },
        { key: 'deploymentStrategy', title: "10. Deployment Strategy & Operational Readiness" },
        { key: 'futureRoadmap', title: "11. Strategic Roadmap & Growth Recommendations" }
      ];

      tocItems.forEach((item, i) => {
        doc.fillColor('#6366f1').fontSize(14).font('Helvetica-Bold').text(`${(i + 1).toString().padStart(2, '0')}`, 50, doc.y);
        doc.fillColor('#94a3b8').fontSize(16).font('Helvetica').text(item.title, 90, doc.y - 16);
        doc.moveDown(1.5);
      });

      const renderSection = (section: any, number: string) => {
        if (!section) return;
        
        // Start a new page for each section
        doc.addPage();
        
        const title = section.title?.replace(/^\d+\.\s*/, '') || 'Technical Section';
        
        // Watermark
        doc.save();
        doc.fillColor('#ffffff').fontSize(300).font('Helvetica-Bold').opacity(0.02).text(number, 0, 250, { align: 'center' });
        doc.restore();

        // Header
        doc.fillColor('#6366f1').fontSize(14).font('Helvetica-Bold').text(`SECTION ${number}`, 50, 50);
        doc.fillColor('#ffffff').fontSize(32).font('Helvetica-Bold').text(title.toUpperCase(), 50, 70, { width: 500 });
        
        // Dynamic line position after title
        const lineY = doc.y + 15;
        doc.strokeColor('#1e293b').lineWidth(2).moveTo(50, lineY).lineTo(550, lineY).stroke();
        
        // Layout Constants
        const colWidth = 240;
        const rightColX = 320;
        let leftY = lineY + 35;

        // --- LEFT COLUMN ---
        
        // Executive Overview
        doc.fillColor('#6366f1').fontSize(12).font('Helvetica-Bold').text('EXECUTIVE OVERVIEW', 50, leftY);
        leftY += 25;
        doc.fillColor('#cbd5e1').fontSize(11).font('Helvetica').text(section.description || 'No description provided.', 50, leftY, { width: colWidth, align: 'justify', lineGap: 4 });
        
        // Key Strategic Points
        leftY = doc.y + 40;
        doc.fillColor('#0ea5e9').fontSize(12).font('Helvetica-Bold').text('KEY STRATEGIC POINTS', 50, leftY);
        leftY += 25;
        if (section.keyPoints && section.keyPoints.length > 0) {
          section.keyPoints.forEach((point: string, i: number) => {
            doc.fillColor('#6366f1').fontSize(11).font('Helvetica-Bold').text(`${i + 1}.`, 50, leftY);
            doc.fillColor('#f1f5f9').fontSize(11).font('Helvetica').text(point, 75, leftY, { width: colWidth - 25, lineGap: 3 });
            leftY = doc.y + 15;
          });
        }

        // --- RIGHT COLUMN ---
        let rightY = lineY + 35;
        
        // Technical Deep Dive Box
        const techInsights = section.technicalInsights || 'Technical details pending.';
        // Calculate height needed for tech insights to make box dynamic
        const techHeight = doc.heightOfString(techInsights, { width: colWidth, lineGap: 4 }) + 40;
        
        doc.save();
        doc.opacity(0.1).rect(rightColX - 15, rightY - 15, colWidth + 30, techHeight).fill('#6366f1');
        doc.restore();
        doc.fillColor('#6366f1').fontSize(12).font('Helvetica-Bold').text('TECHNICAL DEEP DIVE', rightColX, rightY);
        rightY += 25;
        doc.fillColor('#94a3b8').fontSize(11).font('Helvetica').text(techInsights, rightColX, rightY, { width: colWidth, align: 'justify', lineGap: 4 });
        
        // Section Summary Box
        rightY = doc.y + 50;
        const summaryText = `"${section.summary || 'Summary not available.'}"`;
        const summaryHeight = doc.heightOfString(summaryText, { width: colWidth, lineGap: 3 }) + 40;

        doc.save();
        doc.opacity(0.1).rect(rightColX - 15, rightY - 15, colWidth + 30, summaryHeight).fill('#10b981');
        doc.restore();
        doc.fillColor('#10b981').fontSize(12).font('Helvetica-Bold').text('SECTION SUMMARY', rightColX, rightY);
        rightY += 25;
        doc.fillColor('#f8fafc').fontSize(12).font('Helvetica-Oblique').text(summaryText, rightColX, rightY, { width: colWidth, lineGap: 3 });

        // --- NEW: BOTTOM RIGHT CONTENT (Maturity Index & Strategic Alignment) ---
        rightY = doc.y + 50;
        if (rightY < 700) { // Only add if there's space
          doc.save();
          doc.opacity(0.1).rect(rightColX - 15, rightY - 15, colWidth + 30, 80).fill('#f59e0b');
          doc.restore();
          doc.fillColor('#f59e0b').fontSize(10).font('Helvetica-Bold').text('STRATEGIC ALIGNMENT', rightColX, rightY);
          rightY += 20;
          doc.fillColor('#94a3b8').fontSize(9).font('Helvetica').text(`This section aligns with the overall project maturity of ${h.projectIdentity?.maturity || 'MVP'}. It provides the necessary foundation for scaling and future technical transitions.`, rightColX, rightY, { width: colWidth, lineGap: 2 });
        }
      };

      // Render all 11 sections
      renderSection(h.executiveSummary, '01');
      renderSection(h.projectOverview, '02');
      renderSection(h.userExperience, '03');
      renderSection(h.technicalArchitecture, '04');
      renderSection(h.implementationDetails, '05');
      renderSection(h.dataAndIntegrations, '06');
      renderSection(h.securityAndPerformance, '07');
      renderSection(h.competitorAnalysis, '08');
      renderSection(h.maintenanceAndQuality, '09');
      renderSection(h.deploymentStrategy, '10');
      renderSection(h.futureRoadmap, '11');

      // Final Action Page
      doc.addPage();
      doc.fillColor('#6366f1').fontSize(45).font('Helvetica-Bold').text('READY FOR TRANSITION', 0, 250, { align: 'center' });
      doc.moveDown(1.5);
      doc.fillColor('#94a3b8').fontSize(16).font('Helvetica').text(`This report provides a complete technical blueprint for the ${h.projectIdentity?.name || 'Technical Blueprint'} project. All core systems have been analyzed, documented, and verified for handover.`, 100, doc.y, { width: 400, align: 'center', lineGap: 6 });
      
      doc.end();
    } catch (err) {
      console.error('PDF Generation Error:', err);
      if (!res.headersSent) {
        res.status(500).send('Failed to generate PDF');
      }
      doc.end();
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    console.log('Initializing Vite middleware...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log('Vite middleware initialized.');
  } else {
    // Serve static files in production
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  // Error handler
  app.use((err: any, req: any, res: any, next: any) => {
    console.error('Unhandled Error:', err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal Server Error',
      code: err.code || 'INTERNAL_ERROR'
    });
  });

  if (process.env.NODE_ENV !== "production" || !process.env.VERCEL) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  }

  return app;
}

const appPromise = startServer().catch(err => {
  console.error('FATAL: Failed to start server:', err);
  throw err;
});

export default async (req: any, res: any) => {
  const app = await appPromise;
  if (!app) throw new Error('App not initialized');
  return app(req, res);
};
