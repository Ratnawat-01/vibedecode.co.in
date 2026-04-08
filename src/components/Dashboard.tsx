import React, { useState, useEffect } from 'react';
import { 
  BarChart3,
  LayoutDashboard, 
  FolderTree, 
  Network, 
  BookOpen, 
  Code2, 
  Download,
  ChevronRight,
  Zap,
  Box,
  MousePointer2,
  Database,
  FileCode,
  ShieldCheck,
  FileText,
  UserCheck,
  Cpu,
  Layers,
  Terminal,
  Info,
  Sparkles,
  AlertCircle,
  Loader2,
  Settings,
  MessageSquare,
  User as UserIcon,
  Home,
  Rocket,
  RefreshCw,
  Clock,
  Globe,
  ExternalLink,
  CheckCircle2,
  Activity,
  Flag,
  Briefcase,
  Search,
  CheckCircle,
  Shield,
  List,
  XCircle,
  AlertTriangle,
  Users,
  TrendingUp,
  Target,
  Eye,
  GitBranch,
  Lock,
  Package,
  Megaphone,
  Share2,
  BarChart,
  Maximize,
  Copy,
  TestTube,
  Map,
  Play,
  Type
} from 'lucide-react';
import { AnalysisResult, ProjectFile } from '../types';
import { cn } from '../lib/utils';
import { CodeViewer } from './CodeViewer';
import { LearningRecommendations } from './learning/LearningRecommendations';
import { LearningWorkspace } from './learning/LearningWorkspace';
import { Mermaid } from './Mermaid';
import { SecurityIntelligenceDashboard } from './security/SecurityIntelligenceDashboard';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { ModelSelector, AIModel } from './ModelSelector';
import { SettingsModal } from './SettingsModal';
import { ModelSelectorModal } from './ModelSelectorModal';
import { ChatbotPanel } from './ChatbotPanel';
import { useAuth } from '../lib/AuthContext';
import { toast } from 'sonner';

interface DashboardProps {
  analysis: AnalysisResult;
  onClose: () => void;
  onReanalyze: (files: ProjectFile[]) => void;
  selectedModel: AIModel;
  onModelChange: (model: AIModel) => void;
}

type Tab = 'overview' | 'architecture' | 'features' | 'code' | 'diagrams' | 'security-tips' | 'competitor-analysis' | 'hosting-roadmap' | 'handover';

const getRegistrationIcon = (type?: string) => {
  const t = type?.toLowerCase() || '';
  if (t.includes('domain')) return <Globe className="w-5 h-5" />;
  if (t.includes('brand') || t.includes('logo')) return <Sparkles className="w-5 h-5" />;
  if (t.includes('startup') || t.includes('listing')) return <Rocket className="w-5 h-5" />;
  if (t.includes('business')) return <Briefcase className="w-5 h-5" />;
  if (t.includes('ip') || t.includes('patent')) return <Shield className="w-5 h-5" />;
  if (t.includes('trademark')) return <CheckCircle2 className="w-5 h-5" />;
  if (t.includes('social') || t.includes('handle')) return <MessageSquare className="w-5 h-5" />;
  return <Search className="w-5 h-5" />;
};

const resolveUrl = (url?: string, name?: string) => {
  if (!url || url === 'https://...' || url === '#') {
    const n = name?.toLowerCase() || '';
    if (n.includes('github pages') || n.includes('git pages')) return 'https://pages.github.com/';
    if (n.includes('netlify')) return 'https://www.netlify.com/';
    if (n.includes('vercel')) return 'https://vercel.com/';
    if (n.includes('railway')) return 'https://railway.app/';
    if (n.includes('supabase')) return 'https://supabase.com/';
    if (n.includes('heroku')) return 'https://www.heroku.com/';
    if (n.includes('firebase')) return 'https://firebase.google.com/';
    if (n.includes('namecheap')) return 'https://www.namecheap.com/';
    if (n.includes('godaddy')) return 'https://www.godaddy.com/';
    if (n.includes('product hunt')) return 'https://www.producthunt.com/';
    if (n.includes('indie hackers')) return 'https://www.indiehackers.com/';
    if (n.includes('stripe atlas')) return 'https://stripe.com/atlas';
    if (n.includes('google patents')) return 'https://patents.google.com/';
    if (n.includes('wipo')) return 'https://www.wipo.int/';
    if (n.includes('trademarkia')) return 'https://www.trademarkia.com/';
    if (n.includes('uspto')) return 'https://www.uspto.gov/';
    if (n.includes('namechk')) return 'https://namechk.com/';
    if (n.includes('knowem')) return 'https://knowem.com/';
    return '#';
  }
  return url;
};

export const Dashboard: React.FC<DashboardProps> = ({ 
  analysis: initialAnalysis, 
  onClose,
  onReanalyze,
  selectedModel: initialModel,
  onModelChange
}) => {
  const { user, dbUser, token } = useAuth();
  const isLimitReached = dbUser?.access_type === 'single' && dbUser?.analyses_today >= 1;
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [selectedFile, setSelectedFile] = useState<ProjectFile>(initialAnalysis.files?.[0] || { name: 'No files', path: '', content: '', type: 'other', size: 0 });
  const [isExporting, setIsExporting] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isModelModalOpen, setIsModelModalOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [chatWidth, setChatWidth] = useState(400); // Default width in px
  const [selectedModel, setSelectedModel] = useState<AIModel>(initialModel);
  const [connectedProviders, setConnectedProviders] = useState<{provider: string, auth_type: string, is_password_protected: boolean}[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisResult>(initialAnalysis);
  const [chatMessages, setChatMessages] = useState<{role: 'user' | 'assistant', content: string}[]>([]);

  useEffect(() => {
    setAnalysis(initialAnalysis);
  }, [initialAnalysis]);

  useEffect(() => {
    if (user) {
      fetchUserData();
    }
  }, [user]);

  const fetchUserData = async () => {
    try {
      // Fetch profile for selected model
      const profileRes = await fetch('/api/user/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (profileRes.ok) {
        const profile = await profileRes.json();
        if (profile?.selected_model) {
          setSelectedModel(profile.selected_model as AIModel);
        }
      }

      // Fetch credentials
      const credsRes = await fetch('/api/user/credentials', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (credsRes.ok) {
        const creds = await credsRes.json();
        setConnectedProviders(creds);
      }
    } catch (error) {
      console.error('Failed to fetch user data:', error);
    }
  };

  const handleModelSelect = async (model: AIModel) => {
    const provider = model.startsWith('gemini') ? 'gemini' : 
                    model.startsWith('gpt') ? 'gpt' : 
                    model.startsWith('claude') ? 'claude' : null;

    const isConnected = provider === 'gemini' || (provider && connectedProviders.some(p => p.provider === provider));

    if (!isConnected) {
      setIsModelModalOpen(true);
      return;
    }

    const toastId = toast.loading(`Switching to ${model}...`);
    setSelectedModel(model);
    try {
      const res = await fetch('/api/user/model', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ model })
      });
      if (res.ok) {
        onModelChange(model);
        toast.success(`Switched to ${model}`, { id: toastId });
      } else {
        throw new Error('Failed to save preference');
      }
    } catch (error) {
      console.error('Failed to save model preference:', error);
      toast.error('Failed to save model preference', { id: toastId });
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'architecture', label: 'Architecture', icon: Layers },
    { id: 'features', label: 'Features', icon: Box },
    { id: 'code', label: 'Understand Code', icon: Terminal },
    { id: 'diagrams', label: 'Flowcharts', icon: Network },
    { id: 'security-tips', label: 'Security Intelligence', icon: ShieldCheck },
    { id: 'competitor-analysis', label: 'Competitor Analysis', icon: Target },
    { id: 'hosting-roadmap', label: 'Hosting Roadmap', icon: Rocket },
    { id: 'handover', label: 'Handover Report', icon: FileText },
  ];

  const handleExportPDF = async () => {
    setIsExporting(true);
    const toastId = toast.loading('Generating PDF report...');
    try {
      const response = await fetch('/api/export-pdf', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ analysis })
      });

      if (!response.ok) throw new Error('PDF export failed');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `VibeDecode-Report.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success('PDF report exported successfully!', { id: toastId });
    } catch (error) {
      console.error('PDF Export failed:', error);
      toast.error('Failed to generate PDF. Please try again.', { id: toastId });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#020617] overflow-hidden text-slate-200">
      {/* Sidebar */}
      <AnimatePresence mode="wait">
        {isSidebarOpen && (
          <motion.div 
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="w-72 bg-slate-950/50 backdrop-blur-xl border-r border-white/5 flex flex-col z-50"
          >
            <div className="p-8 border-b border-white/5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                    <Zap className="w-6 h-6 text-white fill-white" />
                  </div>
                  <span className="font-bold text-2xl tracking-tight text-white">VibeDecode<span className="text-indigo-500">.co.in</span></span>
                </div>
                <button 
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-2 rounded-lg hover:bg-white/5 text-slate-500 hover:text-white transition-colors lg:hidden"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em]">Multi-Model Intelligence</p>
            </div>

            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              <button
                onClick={onClose}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold text-slate-400 hover:bg-white/5 hover:text-white transition-all duration-300 mb-4 border border-white/5"
              >
                <Home className="w-4 h-4" />
                Back to Home
              </button>
              
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as Tab)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all duration-300",
                    activeTab === tab.id 
                      ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20" 
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  )}
                >
                  <tab.icon className={cn("w-4 h-4", activeTab === tab.id ? "text-white" : "text-slate-500")} />
                  {tab.label}
                </button>
              ))}
            </nav>

            <div className="p-6 border-t border-white/5">
              <div className="glass-card p-4 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center">
                  <UserCheck className="w-4 h-4 text-indigo-400" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Beginner Mode</p>
                  <p className="text-[10px] text-slate-500">Active Learning</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Background Glows */}
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[30%] h-[30%] bg-violet-600/10 blur-[100px] rounded-full pointer-events-none" />

        <header className="h-20 bg-slate-950/20 backdrop-blur-md border-b border-white/5 flex items-center justify-between px-10 z-[100]">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white transition-all active:scale-95"
              title={isSidebarOpen ? "Close Sidebar" : "Open Sidebar"}
            >
              <List className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold text-white capitalize tracking-tight">{activeTab.replace('-', ' ')}</h2>
            <div className="h-5 w-px bg-white/10" />
            <div className="flex items-center gap-2 text-sm text-slate-400 font-medium">
              <Box className="w-4 h-4 text-indigo-400" />
              {analysis.summary?.mainFeatures?.[0] || 'Project Analysis'}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <ModelSelector 
              selectedModel={selectedModel} 
              onModelSelect={handleModelSelect}
              connectedProviders={connectedProviders}
            />
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-400 hover:text-white transition-all active:scale-95"
              title="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setIsChatOpen(!isChatOpen)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95",
                isChatOpen 
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20" 
                  : "bg-white/5 border border-white/10 text-slate-400 hover:text-white"
              )}
            >
              <MessageSquare className="w-4 h-4" />
              Chat with AI
            </button>
            <div className="h-8 w-[1px] bg-white/10 mx-2" />
            <button 
              onClick={handleExportPDF}
              disabled={isExporting}
              className="flex items-center gap-2 px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-sm font-bold text-white transition-all active:scale-95 disabled:opacity-50"
            >
              {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {isExporting ? 'Generating...' : 'Export PDF'}
            </button>
          </div>
        </header>

        <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
        <ModelSelectorModal 
          isOpen={isModelModalOpen} 
          onClose={() => setIsModelModalOpen(false)} 
          onSuccess={(model) => {
            setSelectedModel(model);
            fetchUserData();
          }}
          connectedProviders={connectedProviders}
        />

        <main className="flex-1 overflow-y-auto p-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              {activeTab === 'overview' && (
                <div className="max-w-5xl space-y-10">
                  {/* Project Snapshot */}
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-8 rounded-3xl bg-indigo-500/10 border border-indigo-500/20 relative overflow-hidden group"
                  >
                    <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:opacity-40 transition-opacity">
                      <Sparkles className="w-12 h-12 text-indigo-400" />
                    </div>
                    <div className="relative z-10">
                      <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-widest mb-3">
                        <Zap className="w-4 h-4" />
                        Project Snapshot
                      </div>
                      <h2 className="text-2xl font-bold text-white leading-tight">
                        {analysis.snapshot}
                      </h2>
                    </div>
                  </motion.div>

                  <div className="grid grid-cols-3 gap-6">
                    <div className="glass-panel p-8 col-span-2">
                      <h3 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Sparkles className="w-6 h-6 text-indigo-400" />
                        Project Overview
                      </h3>
                      <p className="text-lg text-slate-300 leading-relaxed mb-6">{analysis.summary?.overview || "No overview available."}</p>
                      
                      <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                          <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Problem Solved</h4>
                          <p className="text-sm text-slate-300">{analysis.summary?.problemSolved || "Not specified"}</p>
                        </div>
                        <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                          <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Who it is for</h4>
                          <p className="text-sm text-slate-300">{analysis.summary?.whoItIsFor || "Not specified"}</p>
                        </div>
                      </div>

                      <div className="p-6 bg-indigo-500/5 border border-indigo-500/20 rounded-2xl">
                        <h4 className="text-sm font-bold text-indigo-300 uppercase tracking-widest mb-3">Beginner-Friendly Analogy</h4>
                        <p className="text-slate-400 italic leading-relaxed">"{analysis.summary?.analogy || analysis.summary?.workingExplanation || 'No analogy provided.'}"</p>
                      </div>
                    </div>
                    <div className="space-y-6">
                      <div className="glass-panel p-6">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Project Type</h4>
                        <p className="text-sm text-indigo-400 font-bold uppercase tracking-wider">{analysis.projectType}</p>
                      </div>
                      <div className="glass-panel p-6">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Target Audience</h4>
                        <p className="text-sm text-slate-300 font-medium">{analysis.summary?.targetAudience || analysis.summary?.whoItIsFor || "Not specified"}</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-8">
                    <div className="glass-panel p-8">
                      <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                        <Zap className="w-5 h-5 text-amber-400" />
                        Main Features
                      </h3>
                      <div className="grid grid-cols-1 gap-3">
                        {(analysis.summary?.mainFeatures || []).map((f, i) => (
                          <div key={i} className="flex items-center gap-3 p-4 bg-white/5 rounded-2xl border border-white/5">
                            <div className="w-2 h-2 rounded-full bg-indigo-500" />
                            <span className="text-sm font-medium text-slate-300">{f}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="glass-panel p-8">
                      <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                        <FolderTree className="w-5 h-5 text-blue-400" />
                        Quick Architecture
                      </h3>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl">
                          <span className="text-xs text-slate-500">Entry Point</span>
                          <span className="text-xs font-mono text-indigo-400">{analysis.architecture?.entryPoint || "Not specified"}</span>
                        </div>
                        <div className="flex justify-between items-center p-3 bg-white/5 rounded-xl">
                          <span className="text-xs text-slate-500">Main Logic</span>
                          <span className="text-xs font-mono text-indigo-400">{analysis.architecture?.mainController || "Not specified"}</span>
                        </div>
                        <div className="p-3 bg-white/5 rounded-xl">
                          <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Organizing Logic</h4>
                          <p className="text-[11px] text-slate-400">{analysis.architecture?.organizingLogic || "Not specified"}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Learning Recommendations Section */}
                  <LearningRecommendations recommendations={analysis.learningRecommendations} />
                </div>
              )}

              {activeTab === 'architecture' && (
                <div className="max-w-5xl space-y-8">
                  <div className="grid grid-cols-3 gap-8">
                    <div className="glass-panel p-8 col-span-2">
                      <h3 className="text-2xl font-bold text-white mb-6">File Structure & Organization</h3>
                      <p className="text-slate-300 mb-8 leading-relaxed">{analysis.architecture?.structureExplanation || "Not specified"}</p>
                      
                      <div className="space-y-6 mb-8">
                        <div>
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Main Layers</h4>
                          <div className="flex flex-wrap gap-2">
                            {analysis.architecture?.mainLayers?.map((layer, i) => (
                              <span key={i} className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold text-indigo-400 border border-white/10">{layer}</span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Major Modules</h4>
                          <div className="flex flex-wrap gap-2">
                            {analysis.architecture?.majorModules?.map((module, i) => (
                              <span key={i} className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold text-slate-400 border border-white/10">{module}</span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4">
                        {(analysis.architecture?.fileResponsibilities || []).map((item, i) => (
                          <div key={i} className="flex items-start gap-6 p-6 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-all">
                            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center shrink-0">
                              <FileCode className="w-6 h-6 text-indigo-400" />
                            </div>
                            <div>
                              <h4 className="font-bold text-white mb-1">{item.file}</h4>
                              <p className="text-sm text-slate-400 leading-relaxed">{item.responsibility}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="glass-panel p-6">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Component Relationships</h4>
                        <p className="text-sm text-slate-300 leading-relaxed">{analysis.architecture?.componentRelationships || "Not specified"}</p>
                      </div>
                      <div className="glass-panel p-6">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Styling Approach</h4>
                        <p className="text-sm text-slate-300 leading-relaxed">{analysis.architecture?.cssResponsibility || "Not specified"}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'features' && (
                <div className="max-w-5xl space-y-8">
                  {analysis.features.map((feature, i) => (
                    <div key={i} className="glass-panel p-8 space-y-8">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                            <Box className="w-6 h-6 text-indigo-400" />
                            {feature.name}
                          </h3>
                          {feature.isSecondary && (
                            <span className="px-2 py-0.5 bg-slate-800 text-slate-500 text-[10px] font-bold uppercase tracking-widest rounded border border-white/5">Secondary</span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          {feature.files.map((f, j) => (
                            <span key={j} className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold text-slate-500 uppercase tracking-widest border border-white/10">
                              {f}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-8">
                        <div className="space-y-6">
                          <div className="p-6 bg-white/5 rounded-2xl border border-white/5">
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">What you see</h4>
                            <p className="text-sm text-slate-300">{feature.userView}</p>
                          </div>
                          <div className="p-6 bg-white/5 rounded-2xl border border-white/5">
                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">What you do</h4>
                            <p className="text-sm text-slate-300">{feature.userAction}</p>
                          </div>
                        </div>
                        <div className="p-6 bg-indigo-500/5 rounded-2xl border border-indigo-500/20">
                          <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-3">What happens internally</h4>
                          <p className="text-sm text-slate-300 leading-relaxed mb-4">{feature.codeLogic}</p>
                          <div className="space-y-3">
                            <div>
                              <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Interaction Type</h5>
                              <p className="text-xs text-slate-400">{feature.interactionType || 'Standard'}</p>
                            </div>
                            {feature.automationBehavior && (
                              <div>
                                <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Automation Behavior</h5>
                                <p className="text-xs text-slate-400">{feature.automationBehavior}</p>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="space-y-6">
                          <div className="p-6 bg-red-500/5 rounded-2xl border border-red-500/20">
                            <h4 className="text-xs font-bold text-red-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                              <AlertCircle className="w-3 h-3" />
                              What breaks if changed?
                            </h4>
                            <p className="text-sm text-slate-300">{feature.breakingChanges}</p>
                          </div>
                          <div className="p-6 bg-emerald-500/5 rounded-2xl border border-emerald-500/20">
                            <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                              <ShieldCheck className="w-3 h-3" />
                              Safe Edit Suggestions
                            </h4>
                            <p className="text-sm text-slate-300">{feature.safeEdits}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'code' && (
                <div className="h-full -mx-10 -mt-8">
                  <LearningWorkspace 
                    analysis={analysis} 
                    onAskQuestion={(question) => {
                      setChatMessages(prev => [...prev, { role: 'user', content: question }]);
                      setIsChatOpen(true);
                    }}
                  />
                </div>
              )}


              {activeTab === 'diagrams' && (
                <div className="max-w-6xl mx-auto space-y-16 pb-20">
                  <div className="space-y-4">
                    <h2 className="text-3xl font-black text-white uppercase tracking-tighter">System Visualizations</h2>
                    <p className="text-lg text-slate-400 leading-relaxed max-w-3xl">
                      Explore the architectural blueprints of your project through interactive flowcharts and data maps.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <section className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-600/20 flex items-center justify-center border border-indigo-500/30">
                          <Network className="w-5 h-5 text-indigo-400" />
                        </div>
                        <div>
                          <h3 className="text-xl font-black text-white tracking-tight">Main Project Flow</h3>
                          <p className="text-xs text-slate-500 font-medium">High-level execution path.</p>
                        </div>
                      </div>
                      <Mermaid id="mainFlow" chart={analysis.diagrams.mainFlow} />
                    </section>

                    <section className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-600/20 flex items-center justify-center border border-amber-500/30">
                          <MousePointer2 className="w-5 h-5 text-amber-400" />
                        </div>
                        <div>
                          <h3 className="text-xl font-black text-white tracking-tight">User Interaction</h3>
                          <p className="text-xs text-slate-500 font-medium">Navigation and interaction.</p>
                        </div>
                      </div>
                      <Mermaid id="interactionFlow" chart={analysis.diagrams.interactionFlow} />
                    </section>

                    <section className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-600/20 flex items-center justify-center border border-blue-500/30">
                          <Box className="w-5 h-5 text-blue-400" />
                        </div>
                        <div>
                          <h3 className="text-xl font-black text-white tracking-tight">Feature Flow</h3>
                          <p className="text-xs text-slate-500 font-medium">Core feature logic.</p>
                        </div>
                      </div>
                      <Mermaid id="featureFlow" chart={analysis.diagrams.featureFlow} />
                    </section>

                    <section className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-600/20 flex items-center justify-center border border-emerald-500/30">
                          <Database className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div>
                          <h3 className="text-xl font-black text-white tracking-tight">Data Flow</h3>
                          <p className="text-xs text-slate-500 font-medium">Information movement.</p>
                        </div>
                      </div>
                      <Mermaid id="dataFlow" chart={analysis.diagrams.dataFlow} />
                    </section>

                    {analysis.diagrams.dependencyFlow && (
                      <section className="space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-indigo-600/20 flex items-center justify-center border border-indigo-500/30">
                            <FolderTree className="w-5 h-5 text-indigo-400" />
                          </div>
                          <div>
                            <h3 className="text-xl font-black text-white tracking-tight">Dependencies</h3>
                            <p className="text-xs text-slate-500 font-medium">File import structure.</p>
                          </div>
                        </div>
                        <Mermaid id="dependencyFlow" chart={analysis.diagrams.dependencyFlow} />
                      </section>
                    )}

                    {analysis.diagrams.logicFlow && (
                      <section className="space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-violet-600/20 flex items-center justify-center border border-violet-500/30">
                            <Code2 className="w-5 h-5 text-violet-400" />
                          </div>
                          <div>
                            <h3 className="text-xl font-black text-white tracking-tight">Function Logic</h3>
                            <p className="text-xs text-slate-500 font-medium">Execution paths.</p>
                          </div>
                        </div>
                        <Mermaid id="logicFlow" chart={analysis.diagrams.logicFlow} />
                      </section>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'security-tips' && (
                analysis.securityTips ? (
                  <SecurityIntelligenceDashboard securityTips={analysis.securityTips} />
                ) : (
                  <div className="max-w-5xl h-[60vh] flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
                      <ShieldCheck className="w-8 h-8 text-indigo-400" />
                    </div>
                    <h3 className="text-xl font-bold text-white">Security Analysis Unavailable</h3>
                    <p className="text-slate-400 max-w-md">
                      This project was analyzed with an older version of VibeDecode.co.in. 
                      Please re-analyze the project to generate the new Security Intelligence report.
                    </p>
                    <button 
                      onClick={() => onReanalyze(analysis.files)}
                      className="mt-6 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-indigo-500/20"
                    >
                      <Sparkles className="w-4 h-4" />
                      Re-analyze Project
                    </button>
                  </div>
                )
              )}

              {activeTab === 'competitor-analysis' && analysis.competitorAnalysis && (
                <div className="max-w-5xl space-y-12 pb-20">
                  <div className="flex flex-col gap-4">
                    <h2 className="text-4xl font-black text-white tracking-tighter">
                      Market & Competitor Intelligence
                    </h2>
                    <p className="text-base text-slate-400 max-w-3xl font-medium leading-relaxed">
                      An automated analysis of existing solutions, competitive advantages, and market potential for your project.
                    </p>
                  </div>

                  {/* 1. Existing Solutions / Competitors */}
                  <div className="glass-panel p-10 rounded-[2.5rem] border-white/10">
                    <h3 className="text-2xl font-black text-white mb-8 flex items-center gap-4">
                      <Search className="w-7 h-7 text-indigo-500" />
                      Existing Solutions & Competitors
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {analysis.competitorAnalysis.competitors?.map((competitor, i) => (
                        <div key={i} className="p-6 bg-white/5 rounded-3xl border border-white/10 hover:bg-white/10 transition-all group relative">
                          {competitor.url && (
                            <a 
                              href={competitor.url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-indigo-500/20 text-slate-500 hover:text-indigo-400 transition-all"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                          <div className="flex items-center justify-between mb-4 pr-8">
                            <h4 className="text-lg font-black text-white">{competitor.name}</h4>
                            <span className={cn(
                              "px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest",
                              competitor.type === 'well-known' ? "bg-indigo-500 text-white" :
                              competitor.type === 'emerging' ? "bg-emerald-500 text-white" :
                              "bg-amber-500 text-white"
                            )}>
                              {competitor.type}
                            </span>
                          </div>
                          <p className="text-sm text-slate-300 mb-4 leading-relaxed">{competitor.description}</p>
                          <div className="pt-4 border-t border-white/5">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Relation to Project</p>
                            <p className="text-xs text-slate-400 italic">{competitor.relationToProject}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2. Competitive Comparison */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="glass-panel p-10 rounded-[2.5rem] border-white/10">
                      <h3 className="text-2xl font-black text-white mb-8 flex items-center gap-4">
                        <TrendingUp className="w-7 h-7 text-emerald-500" />
                        Strengths & Unique Features
                      </h3>
                      <div className="space-y-6">
                        <div className="space-y-3">
                          <h4 className="text-xs font-black text-emerald-400 uppercase tracking-widest">Unique Advantages</h4>
                          <div className="space-y-2">
                            {analysis.competitorAnalysis.comparison?.uniqueFeatures?.map((feature, i) => (
                              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                                <p className="text-sm text-slate-300 font-medium">{feature}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-3">
                          <h4 className="text-xs font-black text-emerald-400 uppercase tracking-widest">Core Strengths</h4>
                          <div className="space-y-2">
                            {analysis.competitorAnalysis.comparison?.strengths?.map((strength, i) => (
                              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
                                <Zap className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                                <p className="text-sm text-slate-300 font-medium">{strength}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="glass-panel p-10 rounded-[2.5rem] border-white/10">
                      <h3 className="text-2xl font-black text-white mb-8 flex items-center gap-4">
                        <AlertTriangle className="w-7 h-7 text-rose-500" />
                        Weaknesses & Gaps
                      </h3>
                      <div className="space-y-6">
                        <div className="space-y-3">
                          <h4 className="text-xs font-black text-rose-400 uppercase tracking-widest">Missing Features</h4>
                          <div className="space-y-2">
                            {analysis.competitorAnalysis.comparison?.missingFeatures?.map((feature, i) => (
                              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-rose-500/5 border border-rose-500/10">
                                <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                                <p className="text-sm text-slate-300 font-medium">{feature}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-3">
                          <h4 className="text-xs font-black text-rose-400 uppercase tracking-widest">Identified Weaknesses</h4>
                          <div className="space-y-2">
                            {analysis.competitorAnalysis.comparison?.weaknesses?.map((weakness, i) => (
                              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-rose-500/5 border border-rose-500/10">
                                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                                <p className="text-sm text-slate-300 font-medium">{weakness}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3. Market Potential & Future Scope */}
                  <div className="glass-panel p-10 rounded-[2.5rem] border-white/10 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-10 opacity-5">
                      <Activity className="w-40 h-40 text-indigo-500" />
                    </div>
                    <div className="relative z-10">
                      <div className="flex flex-col md:flex-row items-center gap-12 mb-12">
                        {/* Success Meter */}
                        <div className="flex flex-col items-center gap-4">
                          <div className="relative w-64 h-40">
                            <svg className="w-full h-full" viewBox="0 0 200 120">
                              {/* Background Arc */}
                              <path
                                d="M 20 100 A 80 80 0 0 1 180 100"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="12"
                                strokeLinecap="round"
                                className="text-white/5"
                              />
                              {/* Progress Arc */}
                              <path
                                d="M 20 100 A 80 80 0 0 1 180 100"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="12"
                                strokeLinecap="round"
                                strokeDasharray={251.3}
                                strokeDashoffset={251.3 * (1 - (analysis.competitorAnalysis.marketPotential?.successScore || 0) / 100)}
                                className={cn(
                                  "transition-all duration-1000 ease-out",
                                  (analysis.competitorAnalysis.marketPotential?.successScore || 0) >= 70 ? "text-emerald-500" :
                                  (analysis.competitorAnalysis.marketPotential?.successScore || 0) >= 40 ? "text-amber-500" :
                                  "text-rose-500"
                                )}
                              />
                              {/* Needle */}
                              <g 
                                className="transition-transform duration-1000 ease-out origin-[100px_100px]"
                                style={{ transform: `rotate(${-90 + (analysis.competitorAnalysis.marketPotential?.successScore || 0) * 1.8}deg)` }}
                              >
                                <path
                                  d="M 100 100 L 100 30"
                                  stroke="currentColor"
                                  strokeWidth="3"
                                  strokeLinecap="round"
                                  className="text-white"
                                />
                                <circle cx="100" cy="100" r="6" fill="currentColor" className="text-white" />
                              </g>
                            </svg>
                            <div className="absolute bottom-0 left-0 right-0 flex flex-col items-center justify-center">
                              <span className="text-5xl font-black text-white leading-none">
                                {analysis.competitorAnalysis.marketPotential?.successScore || 0}%
                              </span>
                              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-1">Market Success Potential</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex-1 space-y-6">
                          <div className="flex items-center justify-between">
                            <h3 className="text-2xl font-black text-white flex items-center gap-4">
                              <BarChart className="w-7 h-7 text-indigo-500" />
                              Market Potential & Future Scope
                            </h3>
                            <div className="flex flex-col items-end">
                              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Overall Judgment</span>
                              <span className={cn(
                                "px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest",
                                analysis.competitorAnalysis.marketPotential?.judgment === 'High potential' ? "bg-emerald-500 text-white" :
                                analysis.competitorAnalysis.marketPotential?.judgment === 'Moderate' ? "bg-amber-500 text-white" :
                                "bg-indigo-500 text-white"
                              )}>
                                {analysis.competitorAnalysis.marketPotential?.judgment}
                              </span>
                            </div>
                          </div>
                          <p className="text-sm text-slate-400 leading-relaxed font-medium">
                            Based on our AI-driven market analysis, your project has a <span className="text-white font-bold">{analysis.competitorAnalysis.marketPotential?.successScore}%</span> probability of succeeding in the current competitive landscape.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
                        <div className="p-6 bg-white/5 rounded-3xl border border-white/10">
                          <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3">Growth Potential</h4>
                          <p className="text-sm text-slate-300 leading-relaxed">{analysis.competitorAnalysis.marketPotential?.growthPotential}</p>
                        </div>
                        <div className="p-6 bg-white/5 rounded-3xl border border-white/10">
                          <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3">Demand Level</h4>
                          <p className="text-sm text-slate-300 leading-relaxed">{analysis.competitorAnalysis.marketPotential?.demandLevel}</p>
                        </div>
                        <div className="p-6 bg-white/5 rounded-3xl border border-white/10">
                          <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3">Scalability Outlook</h4>
                          <p className="text-sm text-slate-300 leading-relaxed">{analysis.competitorAnalysis.marketPotential?.scalabilityOutlook}</p>
                        </div>
                      </div>

                      <div className="p-8 bg-indigo-500/5 rounded-3xl border border-indigo-500/20">
                        <h4 className="text-sm font-black text-indigo-400 uppercase tracking-widest mb-4">Recommended Improvements for Viability</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {analysis.competitorAnalysis.marketPotential?.improvementsForViability?.map((improvement, i) => (
                            <div key={i} className="flex items-center gap-3 p-4 bg-white/5 rounded-2xl border border-white/5">
                              <Sparkles className="w-4 h-4 text-indigo-400" />
                              <p className="text-sm text-slate-300 font-medium">{improvement}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'competitor-analysis' && !analysis.competitorAnalysis && (
                <div className="max-w-5xl h-[60vh] flex flex-col items-center justify-center text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
                    <Target className="w-8 h-8 text-indigo-400" />
                  </div>
                  <h3 className="text-xl font-bold text-white">Market Analysis Unavailable</h3>
                  <p className="text-slate-400 max-w-md">
                    This project was analyzed with an older version of VibeDecode.co.in. 
                    Please re-analyze the project to generate the new Competitor Analysis and market intelligence.
                  </p>
                  <button 
                    onClick={() => onReanalyze(analysis.files)}
                    className="mt-6 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all flex items-center gap-2 shadow-lg shadow-indigo-500/20"
                  >
                    <Sparkles className="w-4 h-4" />
                    Re-analyze Project
                  </button>
                </div>
              )}

              {activeTab === 'hosting-roadmap' && (
                <div className="max-w-5xl space-y-12 pb-20">
                  <div className="flex flex-col gap-4">
                    <h2 className="text-4xl font-black text-white tracking-tighter">
                      {analysis.hostingRoadmap?.title || 'Project Hosting Roadmap'}
                    </h2>
                    <p className="text-base text-slate-400 max-w-3xl font-medium leading-relaxed">
                      A step-by-step guide to taking your project from local development to a live, production-ready environment.
                    </p>
                    {(!analysis.hostingRoadmap?.registrationSuggestions || analysis.hostingRoadmap.registrationSuggestions?.length === 0) && (
                      <button 
                        onClick={() => onReanalyze(analysis.files)}
                        className="w-fit mt-4 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-bold uppercase tracking-widest transition-all flex items-center gap-2 shadow-lg shadow-indigo-600/20"
                      >
                        <Sparkles className="w-4 h-4" />
                        Generate Detailed Roadmap
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-6">
                    {analysis.hostingRoadmap?.steps?.map((step, i) => (
                      <div key={i} className="relative pl-14 group">
                        <div className="absolute left-0 top-0 w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-black text-base z-10 shadow-2xl shadow-indigo-600/40 group-hover:scale-110 transition-transform">
                          {i + 1}
                        </div>
                        {i < (analysis.hostingRoadmap?.steps?.length || 0) - 1 && (
                          <div className="absolute left-4 top-8 w-px h-[calc(100%+1.5rem)] bg-gradient-to-b from-indigo-600/50 to-transparent" />
                        )}
                        <div className="p-6 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-all shadow-xl">
                          <div className="flex items-center justify-between mb-4">
                            <h3 className="text-xl font-black text-white">{step.title}</h3>
                            <div className="flex items-center gap-3">
                              <span className={cn(
                                "px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest",
                                step.difficulty === 'easy' ? "bg-emerald-500 text-white" :
                                step.difficulty === 'medium' ? "bg-amber-500 text-white" :
                                "bg-rose-500 text-white"
                              )}>
                                {step.difficulty}
                              </span>
                              <span className="text-xs text-slate-500 font-bold flex items-center gap-2">
                                <Clock className="w-3.5 h-3.5" />
                                {step.estimatedTime}
                              </span>
                            </div>
                          </div>
                          <p className="text-base text-slate-400 leading-relaxed font-medium">{step.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Idea Registration Section */}
                  <div className="pt-6">
                    <div className="flex flex-col gap-2 mb-8">
                      <h3 className="text-2xl font-black text-white flex items-center gap-3">
                        <Briefcase className="w-6 h-6 text-amber-500" />
                        Idea & Brand Registration
                      </h3>
                      <p className="text-sm text-slate-400 font-medium max-w-2xl">
                        Before you launch, consider protecting your brand and establishing your project's identity on these platforms.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {analysis.hostingRoadmap?.registrationSuggestions?.map((suggestion, i) => (
                        <a 
                          key={i} 
                          href={resolveUrl(suggestion.url, suggestion.platform)} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="p-6 bg-amber-500/5 rounded-2xl border border-amber-500/10 hover:bg-amber-500/10 transition-all group relative overflow-hidden cursor-pointer"
                        >
                          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
                            <Search className="w-16 h-16" />
                          </div>
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-500 shadow-sm">
                                {getRegistrationIcon(suggestion.type)}
                              </div>
                              <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-[10px] font-black uppercase tracking-widest rounded-lg">
                                {suggestion.type}
                              </span>
                            </div>
                            <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 transition-colors" />
                          </div>
                          <h4 className="text-lg font-black text-white mb-1">{suggestion.platform}</h4>
                          <p className="text-xs text-slate-400 leading-relaxed font-medium">{suggestion.description}</p>
                        </a>
                      ))}
                    </div>
                  </div>

                  {/* Launch & Distribution Strategy Section */}
                  {analysis.hostingRoadmap?.launchPlatforms && analysis.hostingRoadmap.launchPlatforms.length > 0 && (
                    <div className="pt-6">
                      <div className="flex flex-col gap-2 mb-8">
                        <h3 className="text-2xl font-black text-white flex items-center gap-3">
                          <Rocket className="w-6 h-6 text-rose-500" />
                          Launch & Distribution Strategy
                        </h3>
                        <p className="text-sm text-slate-400 font-medium max-w-2xl">
                          Strategic platforms to launch and promote your project to reach your target audience.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {analysis.hostingRoadmap.launchPlatforms.map((platform, i) => (
                          <div key={i} className="p-6 bg-rose-500/5 rounded-2xl border border-rose-500/10 hover:bg-rose-500/10 transition-all group relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
                              <Share2 className="w-16 h-16" />
                            </div>
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-rose-500/20 flex items-center justify-center text-rose-500 shadow-sm">
                                  <Megaphone className="w-5 h-5" />
                                </div>
                                <div>
                                  <h4 className="text-lg font-black text-white leading-none">{platform.name}</h4>
                                  <span className="text-[10px] font-black uppercase tracking-widest text-rose-400/70">
                                    {platform.type}
                                  </span>
                                </div>
                              </div>
                              {platform.url && (
                                <a 
                                  href={platform.url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="p-2 bg-white/5 rounded-lg hover:bg-white/10 transition-colors text-slate-400 hover:text-rose-400"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              )}
                            </div>
                            <div className="space-y-3">
                              <div>
                                <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Why this platform?</h5>
                                <p className="text-xs text-slate-300 leading-relaxed font-medium">{platform.whyUseful}</p>
                              </div>
                              <div>
                                <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Project Fit</h5>
                                <p className="text-xs text-slate-400 leading-relaxed font-medium italic">"{platform.projectFit}"</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-6">
                    <div className="flex flex-col gap-2 mb-8">
                      <h3 className="text-2xl font-black text-white flex items-center gap-3">
                        <Globe className="w-6 h-6 text-indigo-500" />
                        Recommended Platforms
                      </h3>
                      <p className="text-sm text-slate-400 font-medium max-w-2xl">
                        Based on your project's architecture, we recommend these platforms for hosting and scaling.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {analysis.hostingRoadmap?.recommendedPlatforms?.map((platform, i) => (
                        <a 
                          key={i} 
                          href={resolveUrl(platform.url, platform.name)} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="p-6 bg-indigo-600/5 rounded-2xl border border-indigo-500/10 hover:bg-indigo-600/10 hover:border-indigo-500/30 transition-all group flex flex-col h-full shadow-lg hover:shadow-indigo-500/10 cursor-pointer"
                        >
                          <div className="flex items-start justify-between mb-4">
                            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30 group-hover:scale-110 transition-transform">
                              <Rocket className="w-5 h-5 text-white" />
                            </div>
                            {platform.trustBadge && (
                              <span className="px-2.5 py-0.5 bg-indigo-500/20 text-indigo-400 text-[10px] font-black uppercase tracking-widest rounded-lg">
                                {platform.trustBadge}
                              </span>
                            )}
                          </div>
                          
                          <div className="flex-1">
                            <h4 className="text-xl font-black text-white mb-2">{platform.name}</h4>
                            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-3">Best For: {platform.bestFor}</p>
                            <p className="text-sm text-slate-400 mb-4 leading-relaxed font-medium">{platform.why}</p>
                          </div>

                          <div className="pt-4 border-t border-white/5 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Pricing</span>
                              <span className="text-xs font-bold text-white">{platform.cost}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Beginner Friendly</span>
                              <div className="flex items-center gap-1">
                                {platform.beginnerFriendly ? (
                                  <CheckCircle className="w-3 h-3 text-emerald-500" />
                                ) : (
                                  <Info className="w-3 h-3 text-amber-500" />
                                )}
                                <span className="text-xs font-bold text-white">{platform.beginnerFriendly ? 'Yes' : 'Moderate'}</span>
                              </div>
                            </div>
                            <div className="mt-2 flex items-center justify-center gap-2 text-indigo-400 text-xs font-bold group-hover:translate-x-1 transition-transform">
                              Visit Website <ExternalLink className="w-3 h-3" />
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>

                  {/* Launch Checklist & Scaling Strategy */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
                    {analysis.hostingRoadmap?.launchChecklist && analysis.hostingRoadmap.launchChecklist.length > 0 && (
                      <div className="glass-panel p-6 rounded-2xl">
                        <h3 className="text-xl font-black text-white mb-6 flex items-center gap-3">
                          <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                          Launch Checklist
                        </h3>
                        <div className="space-y-3">
                          {analysis.hostingRoadmap.launchChecklist.map((item, i) => (
                            <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                              <div className="mt-1 w-4 h-4 rounded-full border-2 border-emerald-500/30 flex items-center justify-center flex-shrink-0">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              </div>
                              <p className="text-xs text-slate-300 font-medium">{item}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {analysis.hostingRoadmap?.scalingStrategy && analysis.hostingRoadmap.scalingStrategy.length > 0 && (
                      <div className="glass-panel p-6 rounded-2xl">
                        <h3 className="text-xl font-black text-white mb-6 flex items-center gap-3">
                          <Activity className="w-6 h-6 text-sky-500" />
                          Scaling Strategy
                        </h3>
                        <div className="space-y-3">
                          {analysis.hostingRoadmap.scalingStrategy.map((item, i) => (
                            <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                              <div className="mt-1 flex-shrink-0">
                                <div className="w-1.5 h-1.5 rounded-full bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.5)]" />
                              </div>
                              <p className="text-xs text-slate-300 font-medium">{item}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'handover' && analysis.handover && (
                <div id="handover-report" className="max-w-5xl mx-auto space-y-8 pb-20 print-report">
                  {/* Report Header */}
                  <div className="glass-panel p-12 rounded-[2rem] border-white/10 bg-slate-950 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/10 blur-[100px] -mr-32 -mt-32" />
                    <div className="absolute bottom-0 left-0 w-64 h-64 bg-sky-600/10 blur-[100px] -ml-32 -mb-32" />
                    
                    <div className="relative z-10">
                      <div className="flex items-center justify-between mb-12">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
                            <Zap className="w-6 h-6 text-white fill-white" />
                          </div>
                          <div>
                            <h1 className="text-2xl font-black text-white tracking-tight">VibeDecode.co.in</h1>
                            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Technical Documentation Engine</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Report ID</p>
                          <p className="text-xs font-mono text-slate-300">VD-{Math.random().toString(36).substring(2, 8).toUpperCase()}</p>
                        </div>
                      </div>

                      <div className="space-y-4 mb-12">
                        <h2 className="text-5xl font-black text-white leading-tight tracking-tighter">
                          {analysis.handover.projectIdentity?.name || "Project Handover Report"}
                        </h2>
                        <p className="text-xl text-slate-400 font-medium max-w-2xl leading-relaxed">
                          A comprehensive technical and business transition document for <span className="text-indigo-400 font-bold">{analysis.handover.projectIdentity?.name}</span>.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-6 gap-6 pt-12 border-t border-white/5">
                        <div>
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Author</p>
                          <p className="text-sm font-bold text-white">{analysis.handover.projectIdentity?.author}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Date</p>
                          <p className="text-sm font-bold text-white">{analysis.handover.projectIdentity?.date}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Version</p>
                          <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-400 text-[10px] font-black uppercase tracking-widest rounded-lg border border-indigo-500/30">
                            v{analysis.handover.projectIdentity?.version}
                          </span>
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Type</p>
                          <p className="text-sm font-bold text-white">{analysis.handover.projectIdentity?.type}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Maturity</p>
                          <p className="text-sm font-bold text-white">{analysis.handover.projectIdentity?.maturity}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Status</p>
                          <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-[10px] font-black uppercase tracking-widest rounded-lg border border-emerald-500/30">
                            Ready for Handover
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Table of Contents */}
                  <div className="glass-panel p-8 rounded-3xl border-white/10 print:hidden mb-12">
                    <h3 className="text-sm font-black text-white uppercase tracking-widest mb-6 flex items-center gap-2">
                      <List className="w-4 h-4 text-indigo-400" />
                      Report Contents
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-3">
                      {[
                        { key: 'executiveSummary', title: "01. Executive Summary" },
                        { key: 'projectOverview', title: "02. Project Overview & Objectives" },
                        { key: 'userExperience', title: "03. User Experience & Feature Journey" },
                        { key: 'technicalArchitecture', title: "04. Technical Architecture & System Design" },
                        { key: 'implementationDetails', title: "05. Implementation Details & Core Logic" },
                        { key: 'dataAndIntegrations', title: "06. Data Management & API Integrations" },
                        { key: 'securityAndPerformance', title: "07. Security Posture & Performance Analysis" },
                        { key: 'competitorAnalysis', title: "08. Competitor Analysis & Market Potential" },
                        { key: 'maintenanceAndQuality', title: "09. Maintenance, Scalability & Code Quality" },
                        { key: 'deploymentStrategy', title: "10. Deployment Strategy & Operational Readiness" },
                        { key: 'futureRoadmap', title: "11. Strategic Roadmap & Growth Recommendations" }
                      ].map((item, i) => (
                        <a key={i} href={`#section-${item.key}`} className="flex items-center gap-3 group cursor-pointer">
                          <span className="text-[10px] font-black text-slate-600 group-hover:text-indigo-400 transition-colors">{(i + 1).toString().padStart(2, '0')}</span>
                          <span className="text-xs font-bold text-slate-400 group-hover:text-white transition-colors">{item.title}</span>
                        </a>
                      ))}
                    </div>
                  </div>

                  {/* Main Sections */}
                  <div className="space-y-12">
                    {[
                      { key: 'executiveSummary', title: "Executive Summary", icon: <FileText className="w-6 h-6" /> },
                      { key: 'projectOverview', title: "Project Overview & Objectives", icon: <Target className="w-6 h-6" /> },
                      { key: 'userExperience', title: "User Experience & Feature Journey", icon: <Users className="w-6 h-6" /> },
                      { key: 'technicalArchitecture', title: "Technical Architecture & System Design", icon: <Cpu className="w-6 h-6" /> },
                      { key: 'implementationDetails', title: "Implementation Details & Core Logic", icon: <Code2 className="w-6 h-6" /> },
                      { key: 'dataAndIntegrations', title: "Data Management & API Integrations", icon: <Database className="w-6 h-6" /> },
                      { key: 'securityAndPerformance', title: "Security Posture & Performance Analysis", icon: <ShieldCheck className="w-6 h-6" /> },
                      { key: 'competitorAnalysis', title: "Competitor Analysis & Market Potential", icon: <BarChart3 className="w-6 h-6" /> },
                      { key: 'maintenanceAndQuality', title: "Maintenance, Scalability & Code Quality", icon: <Maximize className="w-6 h-6" /> },
                      { key: 'deploymentStrategy', title: "Deployment Strategy & Operational Readiness", icon: <Rocket className="w-6 h-6" /> },
                      { key: 'futureRoadmap', title: "Strategic Roadmap & Growth Recommendations", icon: <TrendingUp className="w-6 h-6" /> }
                    ].map((section, index) => {
                      const data = (analysis.handover as any)[section.key];
                      if (!data) return null;

                      return (
                        <section 
                          key={section.key} 
                          id={`section-${section.key}`}
                          className="glass-panel p-12 md:p-16 rounded-[2.5rem] border-white/10 space-y-12 min-h-[1000px] flex flex-col justify-between relative overflow-hidden page-break-after"
                        >
                          {/* Section Watermark */}
                          <div className="absolute top-0 right-0 p-12 opacity-[0.02] pointer-events-none">
                            <div className="text-[20rem] font-black leading-none">{(index + 1).toString().padStart(2, '0')}</div>
                          </div>

                          <div className="space-y-12 relative z-10">
                            <div className="flex items-center justify-between border-b border-white/5 pb-8">
                              <div className="flex items-center gap-6">
                                <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                                  {section.icon}
                                </div>
                                <div>
                                  <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-1">Section {(index + 1).toString().padStart(2, '0')}</p>
                                  <h2 className="text-3xl font-black text-white tracking-tight uppercase">{data.title || section.title}</h2>
                                </div>
                              </div>
                              <div className="hidden md:block text-right">
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Project Handover</p>
                                <p className="text-xs font-bold text-slate-400">Page {(index + 1).toString().padStart(2, '0')} of 11</p>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
                              <div className="lg:col-span-7 space-y-10">
                                <div className="space-y-4">
                                  <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                                    Executive Overview
                                  </h3>
                                  <p className="text-lg text-slate-300 leading-relaxed font-medium">
                                    {data.description}
                                  </p>
                                </div>

                                <div className="space-y-6">
                                  <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                                    Key Strategic Points
                                  </h3>
                                  <div className="grid grid-cols-1 gap-4">
                                    {(data.keyPoints || []).map((point: string, i: number) => (
                                      <div key={i} className="flex items-start gap-4 p-5 bg-white/5 rounded-2xl border border-white/10 group hover:bg-white/10 transition-all">
                                        <div className="w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-[10px] font-black text-indigo-400 shrink-0 mt-0.5">
                                          {i + 1}
                                        </div>
                                        <p className="text-sm text-slate-300 font-bold leading-relaxed">{point}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              <div className="lg:col-span-5 space-y-10">
                                <div className="p-8 bg-indigo-600/5 rounded-[2rem] border border-indigo-500/20 space-y-6 relative overflow-hidden">
                                  <div className="absolute top-0 right-0 p-4 opacity-10">
                                    <Cpu className="w-12 h-12" />
                                  </div>
                                  <h3 className="text-xs font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2">
                                    <Sparkles className="w-4 h-4" />
                                    Technical Deep Dive
                                  </h3>
                                  <p className="text-sm text-slate-300 leading-relaxed font-medium">
                                    {data.technicalInsights}
                                  </p>
                                </div>

                                <div className="p-8 bg-emerald-500/5 rounded-[2rem] border border-emerald-500/20 space-y-4">
                                  <h3 className="text-xs font-black text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4" />
                                    Section Summary
                                  </h3>
                                  <p className="text-sm text-slate-300 leading-relaxed italic font-bold">
                                    "{data.summary}"
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="pt-12 border-t border-white/5 flex items-center justify-between text-[10px] font-black text-slate-600 uppercase tracking-[0.3em]">
                            <div>Generated by VibeDecode.co.in • Confidential</div>
                            <div className="flex items-center gap-4">
                              <span>{analysis.handover.projectIdentity?.name}</span>
                              <div className="w-1 h-1 rounded-full bg-slate-800" />
                              <span>v{analysis.handover.projectIdentity?.version}</span>
                            </div>
                          </div>
                        </section>
                      );
                    })}

                    {/* Final Action Page */}
                    <section className="glass-panel p-16 rounded-[2.5rem] border-white/10 bg-indigo-600/5 flex flex-col items-center justify-center text-center space-y-8 min-h-[600px]">
                      <div className="w-24 h-24 rounded-3xl bg-indigo-600 flex items-center justify-center shadow-2xl shadow-indigo-600/40 mb-4">
                        <Zap className="w-12 h-12 text-white fill-white" />
                      </div>
                      <h2 className="text-4xl font-black text-white tracking-tighter uppercase">Ready for Transition</h2>
                      <p className="text-slate-400 max-w-xl text-lg font-medium leading-relaxed">
                        This report provides a complete technical blueprint for the <span className="text-white font-bold">{analysis.handover.projectIdentity?.name}</span> project. 
                        All core systems have been analyzed, documented, and verified for handover.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-4 pt-8">
                        <button 
                          onClick={() => window.print()}
                          className="px-10 py-5 bg-white text-slate-950 rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 transition-transform shadow-2xl shadow-white/10 flex items-center gap-3"
                        >
                          <Download className="w-5 h-5" />
                          Download Full Report (PDF)
                        </button>
                        <button 
                          onClick={() => {
                            if (isLimitReached) {
                              toast.error("Free limit exceeded for this access code. Please use a different model or get a new code.");
                              return;
                            }
                            onReanalyze(analysis.files);
                          }}
                          className={cn(
                            "px-10 py-5 rounded-2xl font-black uppercase tracking-widest text-xs border transition-colors flex items-center gap-3",
                            isLimitReached 
                              ? "bg-slate-900/50 text-slate-500 border-white/5 cursor-not-allowed" 
                              : "bg-slate-900 text-white border-white/10 hover:bg-slate-800"
                          )}
                          disabled={isLimitReached}
                        >
                          <RefreshCw className="w-5 h-5" />
                          {isLimitReached ? 'Limit Exceeded' : 'Update Analysis'}
                        </button>
                      </div>
                    </section>
                  </div>










                </div>
              )}
              {activeTab === 'handover' && !analysis.handover && (
                <div className="max-w-5xl h-[60vh] flex flex-col items-center justify-center text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
                    <FileText className="w-8 h-8 text-indigo-400" />
                  </div>
                  <h3 className="text-xl font-bold text-white">Handover Report Unavailable</h3>
                  <p className="text-slate-400 max-w-md">
                    This project was analyzed with an older version of VibeDecode.co.in. 
                    Please re-analyze the project to generate the new professional 11-section handover report.
                  </p>
                  <button 
                    onClick={() => {
                      if (isLimitReached) {
                        toast.error("Free limit exceeded for this access code. Please use a different model or get a new code.");
                        return;
                      }
                      onReanalyze(analysis.files);
                    }}
                    disabled={isLimitReached}
                    className={cn(
                      "mt-6 px-6 py-3 text-white rounded-xl font-bold transition-all flex items-center gap-2 shadow-lg",
                      isLimitReached 
                        ? "bg-slate-800 text-slate-500 cursor-not-allowed shadow-none" 
                        : "bg-indigo-600 hover:bg-indigo-500 shadow-indigo-500/20"
                    )}
                  >
                    <Sparkles className="w-4 h-4" />
                    {isLimitReached ? 'Limit Exceeded' : 'Re-analyze Project'}
                  </button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <ChatbotPanel 
        isOpen={isChatOpen} 
        onClose={() => setIsChatOpen(false)} 
        analysis={analysis}
        selectedModel={selectedModel}
        messages={chatMessages}
        setMessages={setChatMessages}
        width={chatWidth}
        onWidthChange={setChatWidth}
      />
    </div>
  );
};
