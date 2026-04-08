import React, { useState } from 'react';
import { Upload, Folder, FileCode, AlertCircle, Loader2, Github, Link as LinkIcon, Sparkles, ArrowRight, Zap, LogOut } from 'lucide-react';
import { cn } from '../lib/utils';
import { ProjectFile } from '../types';
import { fetchGithubRepo } from '../services/github';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { useAuth } from '../lib/AuthContext';

import { AIModel } from './ModelSelector';

interface FileUploadProps {
  onFilesSelected: (files: ProjectFile[]) => void;
  onShowModelDashboard?: () => void;
  selectedModel?: AIModel;
  providerSettings?: any[];
  onLogout?: () => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({ 
  onFilesSelected, 
  onShowModelDashboard,
  selectedModel,
  providerSettings = [],
  onLogout
}) => {
  const { token, dbUser } = useAuth();
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [githubUrl, setGithubUrl] = useState('');

  const isModelFree = selectedModel?.startsWith('gemini') && !providerSettings.some(p => p.provider === 'gemini');
  const isLimitReached = dbUser?.access_type === 'single' && dbUser?.analyses_today >= 1 && isModelFree;
  const isFreeCodeUser = dbUser?.access_type === 'single';

  const handleFiles = async (rawFiles: FileList | null) => {
    if (!rawFiles || isLimitReached) return;
    setIsLoading(true);
    setError(null);
    const toastId = toast.loading('Processing files...');

    try {
      const projectFiles: ProjectFile[] = [];
      let hasHtml = false;
      let totalSize = 0;

      for (let i = 0; i < rawFiles.length; i++) {
        const file = rawFiles[i];
        const path = (file as any).webkitRelativePath || file.name;
        
        // Skip common binary/unnecessary folders
        const skipFolders = ['node_modules', 'dist', 'build', '.git', '.next', 'vendor', 'venv', '__pycache__'];
        if (skipFolders.some(s => path.includes(s))) continue;

        const extension = file.name.split('.').pop()?.toLowerCase();
        
        // Skip binary extensions
        const binaryExtensions = ['png', 'jpg', 'jpeg', 'gif', 'svg', 'ico', 'woff', 'woff2', 'ttf', 'eot', 'mp4', 'webm', 'pdf', 'zip', 'tar', 'gz', 'exe', 'dll', 'so', 'dylib'];
        if (binaryExtensions.includes(extension || '')) continue;

        totalSize += file.size;

        let type: ProjectFile['type'] = 'other';
        if (extension === 'html') {
          type = 'html';
          hasHtml = true;
        } else if (extension === 'css') {
          type = 'css';
        } else if (['js', 'ts', 'jsx', 'tsx'].includes(extension || '')) {
          type = 'js';
        } else if (['py'].includes(extension || '')) {
          type = 'python';
        } else if (['java'].includes(extension || '')) {
          type = 'java';
        } else if (['php'].includes(extension || '')) {
          type = 'php';
        } else if (['sql'].includes(extension || '')) {
          type = 'sql';
        } else if (['json', 'yaml', 'yml', 'toml', 'env', 'txt', 'md'].includes(extension || '')) {
          type = 'config';
        }

        const content = await file.text();
        projectFiles.push({
          name: file.name,
          path,
          content,
          type,
          size: file.size
        });
      }

      toast.success(`Successfully processed ${projectFiles.length} files!`, { id: toastId });
      onFilesSelected(projectFiles);
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message, { id: toastId });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGithubImport = async () => {
    if (!githubUrl) return;
    setIsLoading(true);
    setError(null);
    const toastId = toast.loading('Importing from GitHub...');
    try {
      const files = await fetchGithubRepo(githubUrl, token);
      toast.success(`Successfully imported ${files.length} files from GitHub!`, { id: toastId });
      onFilesSelected(files);
    } catch (err: any) {
      const msg = err.message || "Failed to import from GitHub. Ensure the URL is correct and public.";
      setError(msg);
      toast.error(msg, { id: toastId });
    } finally {
      setIsLoading(false);
    }
  };

  if (isLimitReached) {
    return (
      <div className="w-full max-w-2xl mx-auto">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-12 flex flex-col items-center text-center border-2 border-rose-500/20 bg-rose-500/5 backdrop-blur-2xl rounded-[3rem] relative overflow-hidden"
        >
          {/* Decorative background elements */}
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-rose-500/10 blur-[80px] rounded-full pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-rose-500/10 blur-[80px] rounded-full pointer-events-none" />
          
          <div className="w-20 h-20 bg-rose-500/20 rounded-[2rem] flex items-center justify-center mb-8 shadow-[0_0_40px_rgba(244,63,94,0.2)]">
            <AlertCircle className="w-10 h-10 text-rose-400" />
          </div>
          
          <h3 className="text-3xl font-black text-white mb-4 uppercase tracking-tighter">
            Free Limit <span className="text-rose-400">Exceeded</span>
          </h3>
          
          <p className="text-slate-400 text-lg mb-10 max-w-md leading-relaxed">
            You've reached the free analysis limit for this access code. 
            To continue, please use a different model or get a new code.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center">
            <button
              onClick={() => onShowModelDashboard?.()}
              className="w-full sm:w-auto px-8 py-4 bg-indigo-500 hover:bg-indigo-600 text-white rounded-2xl text-sm font-black tracking-widest transition-all active:scale-95 flex items-center justify-center gap-3 shadow-[0_0_30px_rgba(99,102,241,0.3)] group/btn"
            >
              <Zap className="w-5 h-5 text-amber-400 group-hover/btn:scale-110 transition-transform" />
              USE DIFFERENT MODEL
            </button>
            
            <button
              onClick={() => onLogout?.()}
              className="w-full sm:w-auto px-8 py-4 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-2xl text-sm font-black tracking-widest transition-all active:scale-95 flex items-center justify-center gap-3 border border-white/10"
            >
              <LogOut className="w-5 h-5" />
              BACK TO HOME
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8">
      {isFreeCodeUser && !isLimitReached ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-16 flex flex-col items-center text-center border border-indigo-500/20 bg-indigo-500/5 backdrop-blur-3xl rounded-[3rem] relative overflow-hidden shadow-[0_0_80px_rgba(99,102,241,0.15)]"
        >
          {/* Animated background glow */}
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-indigo-500/10 to-transparent opacity-50 pointer-events-none" />
          
          <div className="w-24 h-24 bg-indigo-500/20 rounded-[2.5rem] flex items-center justify-center mb-10 shadow-[0_0_50px_rgba(99,102,241,0.3)] border border-indigo-500/30 relative z-10">
            <Sparkles className="w-12 h-12 text-indigo-400" />
          </div>
          
          <h3 className="text-4xl font-black text-white mb-6 uppercase tracking-tighter relative z-10">
            Free Access <span className="text-indigo-400">Active</span>
          </h3>
          
          <p className="text-slate-400 text-xl mb-12 max-w-md leading-relaxed font-medium relative z-10">
            You are currently using a single-use access code. 
            Please return to the home page to manage your session.
          </p>
          
          <button
            onClick={() => onLogout?.()}
            className="w-full sm:w-auto px-16 py-5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-2xl text-sm font-black tracking-[0.2em] transition-all active:scale-95 flex items-center justify-center gap-4 border border-indigo-400/30 shadow-[0_0_40px_rgba(99,102,241,0.4)] relative z-10"
          >
            <LogOut className="w-6 h-6" />
            BACK TO HOME
          </button>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {/* Local Upload */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className={cn(
              "group relative p-1 rounded-xl bg-gradient-to-br from-outline-variant/20 to-transparent hover:from-primary/40 transition-all duration-500 cursor-pointer",
              isDragging && "from-primary/60"
            )}
            onDragOver={(e) => { 
              e.preventDefault(); 
              setIsDragging(true); 
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => { 
              e.preventDefault(); 
              setIsDragging(false); 
              handleFiles(e.dataTransfer.files); 
            }}
          >
            <input
              type="file"
              className="absolute inset-0 opacity-0 cursor-pointer z-20"
              {...({ webkitdirectory: "", directory: "", multiple: true } as any)}
              onChange={(e) => handleFiles(e.target.files)}
            />
            <div className="bg-surface-container h-full p-8 rounded-xl flex flex-col items-center gap-4 border border-outline-variant/5">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform duration-300">
                <span className="material-symbols-outlined text-4xl">folder_zip</span>
              </div>
              <div className="text-center">
                <h3 className="text-2xl font-bold plus-jakarta-sans text-secondary">Upload Folder</h3>
                <p className="text-on-surface-variant text-sm mt-1">Directly analyze local repository structures.</p>
              </div>
            </div>
          </motion.div>

          {/* GitHub Import */}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="group relative p-1 rounded-xl bg-gradient-to-br from-outline-variant/20 to-transparent hover:from-primary/40 transition-all duration-500"
          >
            <div className="bg-surface-container h-full p-8 rounded-xl flex flex-col items-center gap-4 border border-outline-variant/5">
              <div className="w-16 h-16 rounded-full bg-tertiary/10 flex items-center justify-center text-tertiary group-hover:scale-110 transition-transform duration-300">
                <span className="material-symbols-outlined text-4xl">terminal</span>
              </div>
              <div className="text-center w-full">
                <h3 className="text-2xl font-bold plus-jakarta-sans text-secondary">GitHub Import</h3>
                <p className="text-on-surface-variant text-sm mt-1 mb-4">Sync your cloud projects for instant insights.</p>
                <div className="flex gap-2 w-full">
                  <input
                    type="text"
                    placeholder="https://github.com/..."
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    className="flex-1 bg-surface-container-highest border border-outline-variant/20 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary transition-all placeholder:text-on-surface-variant/50"
                  />
                  <button
                    onClick={handleGithubImport}
                    disabled={!githubUrl || isLoading}
                    className="bg-primary text-on-primary p-2 rounded-lg transition-all active:scale-90 disabled:opacity-50"
                  >
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {isLoading && (
        <div className="flex flex-col items-center justify-center py-12 animate-in fade-in zoom-in duration-500">
          <div className="relative">
            <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
            <Sparkles className="w-6 h-6 text-indigo-300 absolute -top-2 -right-2 animate-pulse" />
          </div>
          <p className="mt-4 text-indigo-300 font-medium animate-pulse">AI is analyzing your project...</p>
          <div className="mt-6 flex gap-2">
            {["Reading files", "Understanding structure", "Detecting features"].map((step, i) => (
              <div key={i} className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping" />
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">{step}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 animate-in slide-in-from-top-4">
          <AlertCircle className="w-5 h-5" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}
    </div>
  );
};
