import React, { useState } from 'react';
import { Copy, Check, Terminal, Sparkles, ShieldCheck, Zap, Code, ShieldAlert } from 'lucide-react';
import { cn } from '../../lib/utils';
import { toast } from 'sonner';
import { motion } from 'motion/react';

interface MasterSecurityPromptProps {
  prompt?: string;
}

export const MasterSecurityPrompt: React.FC<MasterSecurityPromptProps> = ({ prompt }) => {
  const [copied, setCopied] = useState(false);

  const defaultPrompt = `You are a Senior Security Architect, Penetration Tester, and Backend Engineer.

You will receive a FULL PROJECT CODEBASE (multiple files). 
Assume this is a "vibe-coded project" that may contain hidden vulnerabilities.

Your job is to deeply audit, analyze, and secure the entire project.

----------------------------------------
STEP 1: FULL PROJECT UNDERSTANDING

- Analyze all files and folder structure
- Understand architecture, tech stack, APIs, and data flow
- Identify all entry points:
  - User inputs
  - APIs
  - Authentication flows
  - File uploads

----------------------------------------
STEP 2: COMPLETE SECURITY ANALYSIS

Audit across these categories:

1. 🔐 Secrets & API Security
- Detect exposed API keys, tokens, env leaks
- Check frontend for sensitive data exposure

2. 🧹 Input Validation & Injection Risks
- XSS, SQL Injection, Command Injection
- Unsanitized inputs

3. 🛡️ Authentication & Authorization
- Missing auth checks
- Role-based access issues
- Session/token validation flaws

4. 🗄️ Data Security & RLS
- Improper database access
- Missing row-level security
- Data leakage risks

5. ⏱️ Rate Limiting & Abuse
- Missing API throttling
- AI API abuse risks

6. 🌐 CORS & Headers
- Misconfigured CORS (*)
- Missing security headers

7. 📦 Dependencies
- Vulnerable or outdated packages
- Unsafe libraries

8. 📂 File Upload Security
- File validation issues
- Execution risks

9. ⚙️ Backend & API Security
- Open endpoints
- Missing validation
- Debug exposure

10. 💥 Logic & Edge Case Bugs
- Broken flows
- Race conditions

----------------------------------------
STEP 3: ISSUE REPORT (STRICT FORMAT)

For each issue provide:

- File Name + Line
- Issue Type (Security / Bug / Performance)
- Severity (Low / Medium / High / Critical)
- Why it is dangerous
- Real attack scenario (how hacker exploits it)

----------------------------------------
STEP 4: FIX & IMPROVE

- Rewrite vulnerable code into secure version
- Apply OWASP best practices
- Add:
  - Input validation
  - Authentication checks
  - Secure configs

----------------------------------------
STEP 5: SECURITY SCORE

Give:
- Overall Security Score (0–100)
- Category-wise breakdown
- Production readiness status

----------------------------------------
STEP 6: ATTACK SIMULATION

Think like a hacker:

- Show easiest way to break system
- Show most critical exploit path

----------------------------------------
STEP 7: DEPLOYMENT SECURITY CHECKLIST

Provide final checklist before deployment:
- API keys safety
- Auth validation
- Rate limiting
- Headers
- DB security

----------------------------------------
STEP 8: FINAL OUTPUT FORMAT

1. 🚨 Issues Found (Table)
2. 🔍 Detailed Explanation
3. 🔧 Fixed Code
4. 📊 Security Score
5. ⚠️ Attack Simulation
6. ✅ Deployment Checklist
7. 🚀 Final Verdict (Safe / Needs Fix)

----------------------------------------

RULES:

- Be strict and critical
- Do NOT assume code is safe
- Do NOT give generic answers
- Prioritize real-world risks
- Assume production environment`;

  const finalPrompt = prompt || defaultPrompt;

  const handleCopy = () => {
    navigator.clipboard.writeText(finalPrompt);
    setCopied(true);
    toast.success('Security Prompt copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="glass-panel p-8 border-indigo-500/30 bg-indigo-500/5 relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
        <Sparkles className="w-32 h-32 text-indigo-400" />
      </div>

      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="flex-1 space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-500/20 rounded-2xl border border-indigo-500/30">
              <ShieldCheck className="w-8 h-8 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-2xl font-black text-white tracking-tight">Fix Your App with AI</h3>
              <p className="text-slate-400 font-medium">Use our master security prompt in Cursor, ChatGPT, or Claude</p>
            </div>
          </div>
          <p className="text-sm text-slate-500 leading-relaxed max-w-xl">
            This prompt is specially engineered to turn any AI into a Senior Security Architect. 
            It will deeply audit your entire codebase and provide production-ready secure code rewrites.
          </p>
        </div>

        <button 
          onClick={handleCopy}
          className="flex items-center gap-3 px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 transition-all duration-300 group active:scale-95"
        >
          {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
          {copied ? 'Copied!' : 'Copy Security Prompt'}
        </button>
      </div>

      <div className="mt-8 bg-black/40 rounded-2xl border border-white/5 p-4 relative group/code">
        <div className="absolute top-4 right-4 opacity-0 group-hover/code:opacity-100 transition-opacity">
          <Terminal className="w-4 h-4 text-slate-500" />
        </div>
        <div className="max-h-48 overflow-y-auto custom-scrollbar">
          <pre className="text-xs font-mono text-slate-400 leading-relaxed whitespace-pre-wrap">
            {finalPrompt}
          </pre>
        </div>
      </div>
    </div>
  );
};
