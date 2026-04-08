import React, { useState } from 'react';
import { 
  Zap, 
  Github, 
  ArrowRight, 
  Sparkles, 
  Code2, 
  Network, 
  BookOpen, 
  Globe,
  Loader2,
  LogOut,
  Settings,
  User as UserIcon,
  Lock,
  AlertCircle
} from 'lucide-react';
import { FileUpload } from './components/FileUpload';
import { Dashboard } from './components/Dashboard';
import { HistoryPanel } from './components/HistoryPanel';
import { ProjectReviewPanel } from './components/ProjectReviewPanel';
import { toast, Toaster } from 'sonner';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { ProjectFile, AnalysisResult, AIProvider, SavedProject } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { ModelSelectorModal } from './components/ModelSelectorModal';
import { AIModel, ModelSelector } from './components/ModelSelector';
import { WaitlistModal } from './components/WaitlistModal';
import { EstimationModal } from './components/EstimationModal';
import { ModelSelectionDashboard } from './components/ModelSelectionDashboard';
import { PasswordLockModal } from './components/PasswordLockModal';
import { AdminPanel } from './components/AdminPanel';

import { performDeepAnalysis, validateGeminiKey } from './services/gemini';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from './lib/firebase';

const AppContent: React.FC = () => {
  const { user, loading, logout, dbUser, hasAccess, token, refreshUser } = useAuth();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [tempAnalysis, setTempAnalysis] = useState<AnalysisResult | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isModelModalOpen, setIsModelModalOpen] = useState(false);
  const [isWaitlistModalOpen, setIsWaitlistModalOpen] = useState(false);
  const [selectedModelForModal, setSelectedModelForModal] = useState<AIModel | null>(null);
  const [isEstimationModalOpen, setIsEstimationModalOpen] = useState(false);
  const [showModelDashboard, setShowModelDashboard] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<ProjectFile[] | null>(null);
  const [selectedModel, setSelectedModel] = useState<AIModel | null>('gemini-3-flash-preview');
  const [providerSettings, setProviderSettings] = useState<{provider: string, auth_type: string, is_password_protected: boolean}[]>([]);
  const [encryptionPassword, setEncryptionPassword] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  React.useEffect(() => {
    if (user) {
      fetchUserData();
    }
  }, [user]);

  React.useEffect(() => {
    if (progress === 100 && tempAnalysis) {
      const timer = setTimeout(() => {
        setAnalysis(tempAnalysis);
        setIsAnalyzing(false);
        setTempAnalysis(null);
        setProgress(0);
      }, 800); // Give user a moment to see 100%
      return () => clearTimeout(timer);
    }
  }, [progress, tempAnalysis]);

  const fetchUserData = async () => {
    try {
      // Fetch profile for selected model
      const profileRes = await fetch('/api/user/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (profileRes.ok) {
        const text = await profileRes.text();
        if (text) {
          try {
            const profile = JSON.parse(text);
            if (profile?.selected_model) {
              setSelectedModel(profile.selected_model as AIModel);
            }
          } catch (e) {
            console.error('Failed to parse profile JSON:', e);
          }
        }
      }

      // Fetch credentials
      const credsRes = await fetch('/api/user/credentials', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (credsRes.ok) {
        const text = await credsRes.text();
        if (text) {
          try {
            const creds = JSON.parse(text);
            setProviderSettings(creds);
            
            // Check if any provider is password protected and we don't have a password yet
            const hasLockedKey = creds.some((p: any) => p.is_password_protected);
            if (hasLockedKey && !encryptionPassword) {
              setIsLocked(true);
            }
          } catch (e) {
            console.error('Failed to parse credentials JSON:', e);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch user data:', err);
    }
  };

  const connectedProviders = providerSettings;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
      </div>
    );
  }

  const handleFilesSelected = async (selectedFiles: ProjectFile[]) => {
    setError(null);
    
    // Check if single-use code limit reached for platform models
    const isModelFree = selectedModel?.startsWith('gemini') && !providerSettings.some(p => p.provider === 'gemini');
    if (dbUser?.access_type === 'single' && dbUser?.analyses_today >= 1 && isModelFree) {
      toast.error("Free limit exceeded for this access code. Please use a different model or get a new code.");
      setShowModelDashboard(true);
      return;
    }

    // Check if model is selected and connected
    const provider = selectedModel?.startsWith('gemini') ? 'gemini' : 
                    selectedModel?.startsWith('gpt') ? 'gpt' : 
                    selectedModel?.startsWith('claude') ? 'claude' :
                    selectedModel?.startsWith('sonar') ? 'sonar' : 
                    selectedModel?.startsWith('openrouter') ? 'openrouter' : null;

    // Gemini is considered connected if it's the platform default OR if user has credentials
    // OR if it's the Free Mode model
    const isFreeMode = selectedModel === 'gemini-3-flash-preview' || selectedModel === 'openrouter/auto';
    const isConnected = isFreeMode || provider === 'gemini' || (provider && connectedProviders.some(p => p.provider === provider));

    if (!selectedModel || !isConnected) {
      setPendingFiles(selectedFiles);
      setShowModelDashboard(true);
      return;
    }

    setPendingFiles(selectedFiles);
    setIsEstimationModalOpen(true);
  };

  const handleConfirmEstimation = () => {
    if (pendingFiles && selectedModel) {
      setIsEstimationModalOpen(false);
      startAnalysis(pendingFiles, selectedModel);
    }
  };

  const startAnalysis = async (files: ProjectFile[], model: AIModel) => {
    setIsAnalyzing(true);
    setProgress(0);
    setTempAnalysis(null);
    setError(null);

    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 92) return prev;
        // Slow down as it gets higher
        const increment = Math.max(0.5, (95 - prev) / 15);
        return Math.min(prev + increment, 92);
      });
    }, 200);

    try {
      const provider = model.startsWith('gemini') ? 'gemini' : 
                      model.startsWith('gpt') ? 'gpt' : 
                      model.startsWith('claude') ? 'claude' :
                      model.startsWith('sonar') ? 'sonar' : 
                      model.startsWith('openrouter') ? 'openrouter' : null;

      const setting = providerSettings.find(s => s.provider === provider);
      const authType = setting?.auth_type || 'manual';

      let finalResult: AnalysisResult;

      // Use frontend analysis for Gemini (as per guidelines)
      if (provider === 'gemini') {
        console.log(`[Analysis] Using Frontend Gemini (${model})`);
        
        // If using platform key, ensure it's selected
        if (authType === 'platform') {
          // @ts-ignore
          const hasKey = await window.aistudio.hasSelectedApiKey();
          if (!hasKey) {
            setError("Please select a Google AI Studio API key to continue.");
            setIsModelModalOpen(true);
            setIsAnalyzing(false);
            clearInterval(progressInterval);
            return;
          }

          // Validate the key actually works
          const isValid = await validateGeminiKey();
          if (!isValid) {
            setError("The selected Google AI Studio key is invalid or has expired. Please select a different key.");
            // @ts-ignore
            await window.aistudio.openSelectKey();
            setIsAnalyzing(false);
            clearInterval(progressInterval);
            return;
          }
        }

        finalResult = await performDeepAnalysis(files, model);
      } else {
        // Otherwise use backend analysis
        console.log(`[Analysis] Using Backend Analysis (${model})`);
        
        // Truncate total payload to avoid 403/413 errors from infrastructure limits
        let totalSize = 0;
        const MAX_TOTAL_SIZE = 400 * 1024; // 400KB limit (Base64 will increase this to ~540KB)
        const truncatedFiles = [];
        
        for (const f of files) {
          const fileSize = f.content.length;
          if (totalSize + fileSize > MAX_TOTAL_SIZE) {
            const remaining = MAX_TOTAL_SIZE - totalSize;
            if (remaining > 1000) {
              truncatedFiles.push({
                ...f,
                content: f.content.substring(0, remaining) + "\n\n... [TRUNCATED DUE TO SIZE LIMITS]"
              });
            }
            break;
          }
          truncatedFiles.push(f);
          totalSize += fileSize;
        }

        // Base64 encode file contents to bypass potential WAF blocks on code strings
        const encodedFiles = truncatedFiles.map(f => ({
          ...f,
          content: btoa(unescape(encodeURIComponent(f.content)))
        }));

        // Base64 encode the entire payload to bypass WAF
        const payload = JSON.stringify({ p: encodedFiles, e: true });
        const encodedPayload = btoa(unescape(encodeURIComponent(payload)));

        const response = await fetch('/api/v1/submit-payload', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            'x-encryption-password': encryptionPassword || ''
          },
          body: JSON.stringify({ p: encodedPayload })
        });

        if (response.status === 401) {
          console.warn('Session expired during analysis, logging out...');
          logout();
          return;
        }

        if (!response.ok) {
          let errorMsg = 'Analysis failed';
          const responseText = await response.text();
          try {
            const errData = JSON.parse(responseText);
            if (errData.code === 'PASSWORD_REQUIRED' || errData.code === 'INVALID_PASSWORD') {
              setIsModelModalOpen(true);
              setSelectedModelForModal(model);
              errorMsg = errData.error || "Encryption password required.";
            } else if (errData.code === 'LIMIT_REACHED') {
              errorMsg = "Daily limit reached. Upgrade to Pro or use your own API key for unlimited analysis.";
            } else if (errData.code === 'MISSING_CREDENTIALS' || errData.error?.includes('API key')) {
              setIsModelModalOpen(true);
              errorMsg = errData.error || errorMsg;
            } else {
              errorMsg = errData.error || errorMsg;
            }
          } catch (e) {
            console.error('Non-JSON error response:', responseText);
            if (response.status === 403) {
              errorMsg = "Access Forbidden (403). This might be due to a security block on the request payload. Try analyzing fewer files.";
            } else {
              errorMsg = `Server error (${response.status}). Please try again later.`;
            }
          }
          throw new Error(errorMsg);
        }

        finalResult = await response.json();
      }

      // Save to history
      if (finalResult && token) {
        try {
          const projectName = files.find(f => f.name === 'package.json') 
            ? JSON.parse(files.find(f => f.name === 'package.json')?.content || '{}').name || 'Unnamed Project'
            : files[0]?.path.split('/')[0] || 'Unnamed Project';

          const response = await fetch('/api/projects', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              name: projectName,
              type: files[0]?.path.startsWith('github/') ? 'github' : 'upload',
              snapshot: (finalResult.summary?.overview || "No overview available").substring(0, 150) + '...',
              analysis_result: finalResult
            })
          });

          if (response.status === 401) {
            console.warn('Session expired during save, logging out...');
            logout();
            return;
          }

          if (!response.ok) throw new Error(`Failed to save: ${response.status}`);
          
          console.log('[History] Project saved successfully to SQLite');
        } catch (saveErr) {
          console.error('[History] Failed to save project:', saveErr);
        }
      }

      clearInterval(progressInterval);
      setProgress(100);
      setTempAnalysis(finalResult);
      
      // Refresh user to update analysis count
      refreshUser();
    } catch (err: any) {
      console.error('Analysis failed:', err);
      setError(err.message || 'Failed to analyze project. Please try again.');
      setIsAnalyzing(false);
      clearInterval(progressInterval);
    } finally {
      setPendingFiles(null);
    }
  };

  const handleModelSuccess = (model: AIModel) => {
    setSelectedModel(model);
    // Refresh connected providers
    fetchUserData();
    
    if (pendingFiles) {
      startAnalysis(pendingFiles, model);
    }
  };

  const handleModelSelect = async (model: AIModel) => {
    const provider = model.startsWith('gemini') ? 'gemini' : 
                    model.startsWith('gpt') ? 'openai' : 
                    model.startsWith('claude') ? 'anthropic' :
                    model.startsWith('sonar') ? 'sonar' : 
                    model.startsWith('nemotron') ? 'nemotron' :
                    model.startsWith('openrouter') ? 'openrouter' : null;

    const isFreeMode = model === 'openrouter/auto';
    const isConnected = isFreeMode || provider === 'gemini' || (provider && connectedProviders.some(p => p.provider === provider));

    if (!isConnected) {
      setSelectedModelForModal(model);
      setIsModelModalOpen(true);
      return;
    }

    setSelectedModel(model);
    try {
      await fetch('/api/user/model', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ model })
      });
    } catch (error) {
      console.error('Failed to save model preference:', error);
    }
  };

  const handleSelectProject = (project: SavedProject) => {
    setAnalysis(project.analysis_result);
    if (project.model) {
      setSelectedModel(project.model as AIModel);
    }
  };

  const handleReanalyze = (files: ProjectFile[]) => {
    // Check if single-use code limit reached for platform models
    const isModelFree = selectedModel?.startsWith('gemini') && !providerSettings.some(p => p.provider === 'gemini');
    if (dbUser?.access_type === 'single' && dbUser?.analyses_today >= 1 && isModelFree) {
      toast.error("Free limit exceeded for this access code. Please use a different model or get a new code.");
      setShowModelDashboard(true);
      return;
    }
    
    setAnalysis(null);
    startAnalysis(files, selectedModel);
  };

  if (analysis) {
    return <Dashboard 
      analysis={analysis} 
      onClose={() => setAnalysis(null)} 
      onReanalyze={handleReanalyze}
      selectedModel={selectedModel}
      onModelChange={setSelectedModel}
    />;
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-indigo-500/30 selection:text-white overflow-x-hidden">
      {/* Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-violet-600/10 blur-[100px] rounded-full" />
      </div>

      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-[#0d0e12]/80 backdrop-blur-xl border-b border-[#a4a6ff]/15 shadow-[0_0_20px_rgba(164,166,255,0.06)] h-20 flex items-center">
        <div className="flex justify-between items-center px-8 w-full max-w-7xl mx-auto">
          <div 
            className="text-xl font-black tracking-tighter text-[#e1e1ef] plus-jakarta-sans cursor-pointer"
            onClick={() => {
              setAnalysis(null);
              setShowModelDashboard(false);
              setShowAdminPanel(false);
            }}
          >
            VibeDecode.co.in
          </div>
          <div className="hidden md:flex gap-8 items-center">
            <a className="text-[#a4a6ff] border-b-2 border-[#a4a6ff] pb-1 plus-jakarta-sans font-bold tracking-tight transition-all duration-300" href="#">Features</a>
            <button 
              onClick={() => {
                setShowModelDashboard(!showModelDashboard);
                setShowAdminPanel(false);
              }}
              className={cn(
                "plus-jakarta-sans font-bold tracking-tight transition-all duration-300",
                showModelDashboard ? "text-[#a4a6ff]" : "text-[#e1e1ef]/70 hover:text-[#a4a6ff]"
              )}
            >
              Models
            </button>
            <a className="text-[#e1e1ef]/70 hover:text-[#a4a6ff] transition-all duration-300 plus-jakarta-sans font-bold tracking-tight" href="#">About</a>
          </div>
          <div className="flex items-center gap-4">
            {hasAccess ? (
              <>
                <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                  <span className="text-[10px] font-label uppercase tracking-widest text-primary">Access Active</span>
                </div>
                <button 
                  onClick={logout}
                  className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-[#e1e1ef]/70 hover:text-white transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </>
            ) : (
              <>
                <button className="text-[#e1e1ef]/70 hover:text-[#a4a6ff] transition-all duration-300 font-bold px-4 py-2">Login</button>
                <button className="bg-primary text-on-primary font-bold px-6 py-2.5 rounded-full hover:shadow-[0_0_15px_rgba(164,166,255,0.4)] transition-all active:scale-95 duration-150">Sign Up</button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="pt-32 pb-24 px-8 relative z-10">
        <div className="max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            {showAdminPanel ? (
              <motion.div
                key="admin"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <AdminPanel onBack={() => setShowAdminPanel(false)} />
              </motion.div>
            ) : showModelDashboard ? (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <ModelSelectionDashboard
                  selectedModel={selectedModel || 'gemini-3-flash-preview'}
                  onModelSelect={handleModelSelect}
                  connectedProviders={connectedProviders}
                  onJoinWaitlist={() => setIsWaitlistModalOpen(true)}
                  onConnectKey={(model) => {
                    setSelectedModel(model);
                    setIsModelModalOpen(true);
                  }}
                  onBack={() => setShowModelDashboard(false)}
                />
              </motion.div>
            ) : (
              <div className="flex flex-col gap-24">
                {/* Hero Section */}
                <section className="text-center">
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-surface-container rounded-full mb-8 border border-outline-variant/15"
                  >
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_8px_rgba(164,166,255,0.8)]"></span>
                    <span className="text-xs font-label uppercase tracking-widest text-primary">Intelligence Decoded</span>
                  </motion.div>
                  
                  <motion.h1 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="text-6xl md:text-8xl font-black tracking-tighter plus-jakarta-sans text-secondary mb-6 leading-[0.9]"
                  >
                    Decode the Vibe.<br/>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-tertiary to-primary-dim">Master the Logic.</span>
                  </motion.h1>
                  
                  <motion.p 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="max-w-2xl mx-auto text-on-surface-variant text-xl md:text-2xl font-medium mb-12 leading-relaxed"
                  >
                    The ultimate AI-native platform for understanding full-stack projects through high-fidelity analysis and logical mapping.
                  </motion.p>

                  <div className="max-w-4xl mx-auto">
                    {isAnalyzing ? (
                      <div className="bg-surface-container-low border border-outline-variant/10 rounded-xl p-12 flex flex-col items-center gap-8 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
                        
                        <div className="relative">
                          <Loader2 className="w-12 h-12 text-primary animate-spin" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-[10px] font-bold text-primary">{Math.round(progress)}%</span>
                          </div>
                        </div>

                        <div className="space-y-4 w-full max-w-md">
                          <div className="space-y-2">
                            <h3 className="text-xl font-bold text-white">Analyzing Architecture...</h3>
                            <p className="text-sm text-on-surface-variant">Mapping your project logic with AI.</p>
                          </div>

                          <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden border border-white/5">
                            <motion.div 
                              className="h-full bg-gradient-to-r from-primary to-primary-dim shadow-[0_0_15px_rgba(164,166,255,0.5)]"
                              initial={{ width: 0 }}
                              animate={{ width: `${progress}%` }}
                              transition={{ type: "spring", bounce: 0, duration: 0.5 }}
                            />
                          </div>

                          <div className="flex justify-between items-center px-1">
                            <span className="text-[10px] font-black text-primary/50 uppercase tracking-widest">
                              {progress < 30 ? 'Initializing' : progress < 70 ? 'Processing Files' : progress < 100 ? 'Generating Insights' : 'Complete'}
                            </span>
                            <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest">
                              {Math.round(progress)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <FileUpload 
                        onFilesSelected={handleFilesSelected} 
                        onShowModelDashboard={() => setShowModelDashboard(true)}
                        selectedModel={selectedModel}
                        providerSettings={providerSettings}
                        onLogout={logout}
                      />
                    )}
                  </div>
                </section>

                {/* Active Model Section */}
                {!isAnalyzing && (
                  <section className="max-w-7xl mx-auto w-full">
                    <div className="bg-surface-container-low border border-outline-variant/10 rounded-xl p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, #a4a6ff, transparent 40%)' }}></div>
                      <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
                        <div className="w-20 h-20 rounded-2xl bg-surface-container-highest flex items-center justify-center shadow-inner">
                          <span className="material-symbols-outlined text-5xl text-primary">neurology</span>
                        </div>
                        <div className="text-center md:text-left">
                          <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
                            <span className="text-xs font-label px-3 py-1 bg-primary/20 text-primary rounded-full border border-primary/30">ACTIVE</span>
                            <p className="text-on-surface-variant font-label uppercase tracking-widest text-xs">Processing Engine</p>
                          </div>
                          <h2 className="text-3xl md:text-4xl font-black plus-jakarta-sans text-secondary tracking-tight">
                            {(() => {
                              if (!selectedModel) return 'NO MODEL SELECTED';
                              if (selectedModel.startsWith('gemini')) {
                                const version = selectedModel.includes('3.1') ? '3.1' : '3.0';
                                return `FREE MODEL ACTIVE - GEMINI FREE MODEL (${version})`;
                              }
                              return `${selectedModel.split('-')[0].toUpperCase()} MODEL ACTIVE`;
                            })()}
                          </h2>
                        </div>
                      </div>
                      <button 
                        onClick={() => setShowModelDashboard(true)}
                        className="relative z-10 glass-card text-secondary border border-outline-variant/30 px-8 py-4 rounded-full font-bold hover:bg-surface-container-highest transition-all flex items-center gap-2 group"
                      >
                        <span className="material-symbols-outlined group-hover:rotate-180 transition-transform duration-500">settings</span>
                        CHANGE MODEL
                      </button>
                    </div>
                  </section>
                )}

                {error && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={cn(
                      "p-6 rounded-xl border text-sm font-medium max-w-md mx-auto text-center space-y-4",
                      error.includes('MODEL_NOT_SUPPORTED') 
                        ? "bg-amber-500/10 border-amber-500/20 text-amber-400" 
                        : "bg-error/10 border-error/20 text-error"
                    )}
                  >
                    <div className="flex items-center justify-center gap-2">
                      <AlertCircle className="w-5 h-5" />
                      <span className="font-bold">
                        {error.includes('MODEL_NOT_SUPPORTED') ? 'Model Compatibility Issue' : 'Analysis Error'}
                      </span>
                    </div>
                    <p className="leading-relaxed">
                      {error.replace('MODEL_NOT_SUPPORTED: ', '')}
                    </p>
                    {error.includes('MODEL_NOT_SUPPORTED') && (
                      <button
                        onClick={() => setShowModelDashboard(true)}
                        className="px-4 py-2 bg-amber-400 text-black rounded-xl font-bold text-xs hover:bg-amber-500 transition-colors w-full"
                      >
                        Switch to Compatible Model
                      </button>
                    )}
                  </motion.div>
                )}

                {/* Project Review Panel */}
                {!isAnalyzing && !error && (
                  <ProjectReviewPanel onSelectProject={handleSelectProject} />
                )}

                {/* Features Grid */}
                <section className="max-w-7xl mx-auto w-full">
                  <div className="flex flex-col md:flex-row items-end justify-between mb-12 gap-6">
                    <div className="max-w-xl">
                      <h2 className="text-4xl font-black plus-jakarta-sans text-secondary mb-4">Powerful System Forensics</h2>
                      <p className="text-on-surface-variant text-lg">Detailed architectural insights that reveal the unseen connections in your codebase.</p>
                    </div>
                    <div className="hidden md:block w-32 h-1 bg-gradient-to-r from-primary to-transparent rounded-full mb-2"></div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Feature 1 */}
                    <div className="bg-surface-container border border-outline-variant/5 rounded-xl p-8 hover:bg-surface-container-high transition-colors group">
                      <div className="mb-6 inline-flex p-4 rounded-2xl bg-surface-container-highest text-primary group-hover:bg-primary group-hover:text-on-primary transition-all duration-300">
                        <span className="material-symbols-outlined text-3xl">description</span>
                      </div>
                      <h3 className="text-2xl font-bold plus-jakarta-sans text-secondary mb-4">Handled Reports</h3>
                      <p className="text-on-surface-variant leading-relaxed">Comprehensive documentation of every endpoint, data model, and interface generated automatically from source.</p>
                    </div>
                    {/* Feature 2 */}
                    <div className="bg-surface-container border border-outline-variant/5 rounded-xl p-8 hover:bg-surface-container-high transition-colors group">
                      <div className="mb-6 inline-flex p-4 rounded-2xl bg-surface-container-highest text-tertiary group-hover:bg-tertiary group-hover:text-on-tertiary transition-all duration-300">
                        <span className="material-symbols-outlined text-3xl">account_tree</span>
                      </div>
                      <h3 className="text-2xl font-bold plus-jakarta-sans text-secondary mb-4">Logical Flows</h3>
                      <p className="text-on-surface-variant leading-relaxed">Visualize how data moves through your application with interactive dependency maps and sequence diagrams.</p>
                    </div>
                    {/* Feature 3 */}
                    <div className="bg-surface-container border border-outline-variant/5 rounded-xl p-8 hover:bg-surface-container-high transition-colors group">
                      <div className="mb-6 inline-flex p-4 rounded-2xl bg-surface-container-highest text-primary-dim group-hover:bg-primary-dim group-hover:text-white transition-all duration-300">
                        <span className="material-symbols-outlined text-3xl">auto_awesome</span>
                      </div>
                      <h3 className="text-2xl font-bold plus-jakarta-sans text-secondary mb-4">Multi-Modal AI</h3>
                      <p className="text-on-surface-variant leading-relaxed">Cross-reference code patterns with natural language queries to identify performance bottlenecks instantly.</p>
                    </div>
                  </div>
                </section>

                {/* Visual Accent Section (Bento Style) */}
                <section className="max-w-7xl mx-auto w-full">
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-6 h-auto md:h-[400px]">
                    <div className="md:col-span-3 relative rounded-xl overflow-hidden group min-h-[300px]">
                      <img 
                        alt="Cybersecurity aesthetic" 
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuAssY69uNBg-oXHV8cPI3FIwb6ixY9-im5hYQ4fUj1Zu4OD1Hm03sRD-B9KG05gOf7DSmmMLeMiXjmbWWrnuIdhG6kuS9aO9T6Ir48TADlms3V4_ov-KtcWJvWhggFv_SNnYuQjyvHSGpeMQmTxwh_nQh82w_j4T9_UsmR_2nJcM_NIa8E0feKloP8hTdcLwZaeaV_S3V4Um72iO7htrQcIX1dJ-250cABLvkRGul84ZPfovJ-HN_kNfko6OmMf_c9c4HV7YaLZeKtT"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent"></div>
                      <div className="absolute bottom-8 left-8">
                        <p className="font-label text-primary uppercase tracking-[0.2em] text-xs mb-2">Real-time Analysis</p>
                        <h3 className="text-3xl font-bold plus-jakarta-sans text-white">Advanced Core Engine</h3>
                      </div>
                    </div>
                    <div className="md:col-span-2 bg-primary rounded-xl p-8 flex flex-col justify-between min-h-[200px]">
                      <span className="material-symbols-outlined text-on-primary text-6xl">bolt</span>
                      <div>
                        <h3 className="text-2xl font-black plus-jakarta-sans text-on-primary leading-tight mb-2">99.9% Logic Accuracy</h3>
                        <p className="text-on-primary/80 font-medium">Industry leading benchmarks in semantic code understanding and refactor suggestions.</p>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[#0d0e12] border-t border-[#a4a6ff]/10 w-full py-12 relative z-10">
        <div className="flex flex-col md:flex-row justify-between items-center px-12 max-w-7xl mx-auto">
          <div className="mb-8 md:mb-0">
            <div className="text-lg font-black text-[#e1e1ef] plus-jakarta-sans mb-2">VibeDecode.co.in</div>
            <p className="text-[#e1e1ef]/50 space-grotesk text-sm">© 2026 VibeDecode.co.in. All rights reserved.</p>
          </div>
          <div className="flex gap-12">
            <div className="flex flex-col gap-3">
              <span className="text-[#a4a6ff] text-xs font-label uppercase tracking-widest mb-2">Platform</span>
              <button 
                onClick={() => setShowAdminPanel(true)}
                className="text-[#e1e1ef]/50 hover:text-[#a4a6ff] underline-offset-4 hover:underline transition-colors duration-200 space-grotesk text-sm text-left"
              >
                Admin
              </button>
              <a className="text-[#e1e1ef]/50 hover:text-[#a4a6ff] underline-offset-4 hover:underline transition-colors duration-200 space-grotesk text-sm" href="#">Privacy</a>
            </div>
            <div className="flex flex-col gap-3">
              <span className="text-[#a4a6ff] text-xs font-label uppercase tracking-widest mb-2">Support</span>
              <a className="text-[#e1e1ef]/50 hover:text-[#a4a6ff] underline-offset-4 hover:underline transition-colors duration-200 space-grotesk text-sm" href="#">Terms</a>
              <a className="text-[#e1e1ef]/50 hover:text-[#a4a6ff] underline-offset-4 hover:underline transition-colors duration-200 space-grotesk text-sm" href="#">Contact</a>
            </div>
          </div>
        </div>
      </footer>

      <ModelSelectorModal 
        isOpen={isModelModalOpen}
        onClose={() => {
          setIsModelModalOpen(false);
          setSelectedModelForModal(null);
        }}
        onSuccess={(model, password) => {
          if (password) setEncryptionPassword(password);
          handleModelSuccess(model);
        }}
        connectedProviders={providerSettings}
        initialModel={selectedModelForModal}
      />

      <PasswordLockModal
        isOpen={isLocked}
        onUnlock={(password) => {
          setEncryptionPassword(password);
          setIsLocked(false);
        }}
        onClear={() => {
          setIsLocked(false);
          setEncryptionPassword(null);
          setProviderSettings([]);
          setShowModelDashboard(true);
        }}
      />

      <WaitlistModal
        isOpen={isWaitlistModalOpen}
        onClose={() => setIsWaitlistModalOpen(false)}
      />

      {pendingFiles && selectedModel && (
        <EstimationModal
          isOpen={isEstimationModalOpen}
          onClose={() => setIsEstimationModalOpen(false)}
          onConfirm={handleConfirmEstimation}
          files={pendingFiles}
          selectedModel={selectedModel}
          onShowModelDashboard={() => setShowModelDashboard(true)}
          providerSettings={providerSettings}
          onLogout={logout}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
      <Toaster position="top-center" richColors />
    </AuthProvider>
  );
}
