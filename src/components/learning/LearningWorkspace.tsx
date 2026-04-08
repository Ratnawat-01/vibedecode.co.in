import React, { useState, useEffect } from 'react';
import { 
  FileCode, 
  BookOpen, 
  MessageSquare, 
  ChevronLeft, 
  ChevronRight, 
  Layout, 
  Search,
  Sparkles,
  Zap,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  X,
  Globe,
  Database,
  Cpu,
  Terminal,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileExplorer } from './FileExplorer';
import { CodeViewer } from './CodeViewer';
import { CodeBreakdown } from './CodeBreakdown';
import { ChatPanel } from './ChatPanel';
import { AnalysisResult, ProjectFile, FileBreakdown, CodeChunk } from '../../types';
import { cn } from '../../lib/utils';

interface LearningWorkspaceProps {
  analysis: AnalysisResult;
  onAskQuestion: (question: string) => void;
}

type ViewMode = 'global' | 'file' | 'explanation';

export const LearningWorkspace: React.FC<LearningWorkspaceProps> = ({ 
  analysis, 
  onAskQuestion 
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('global');
  const [selectedFile, setSelectedFile] = useState<ProjectFile | null>(analysis.files?.[0] || null);
  const [activeBreakdown, setActiveBreakdown] = useState<FileBreakdown | null>(null);
  const [activeChunk, setActiveChunk] = useState<CodeChunk | undefined>(undefined);
  const [isFileExplorerOpen, setIsFileExplorerOpen] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<any[]>([]);

  // Auto-open chat when a question is asked
  const handleAskQuestion = (question: string) => {
    setIsChatOpen(true);
    setChatMessages(prev => [...prev, { role: 'user', content: question }]);
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 text-white overflow-hidden">
      {/* Top Navigation Bar */}
      <div className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/50 backdrop-blur-xl z-20">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20">
              <Layout className="w-4 h-4 text-white" />
            </div>
            <h2 className="text-sm font-black uppercase tracking-widest text-white">Code Learning Workspace</h2>
          </div>
          
          <div className="h-8 w-px bg-slate-800" />

          <div className="flex bg-slate-950 rounded-xl p-1 border border-slate-800">
            <button
              onClick={() => setViewMode('global')}
              className={cn(
                "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2",
                viewMode === 'global' 
                  ? "bg-indigo-600 text-white shadow-lg" 
                  : "text-slate-500 hover:text-slate-300"
              )}
            >
              <Globe className="w-3 h-3" />
              Project Overview
            </button>
            <button
              onClick={() => setViewMode('file')}
              className={cn(
                "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2",
                viewMode === 'file' 
                  ? "bg-indigo-600 text-white shadow-lg" 
                  : "text-slate-500 hover:text-slate-300"
              )}
            >
              <FileCode className="w-3 h-3" />
              File Mode
            </button>
            <button
              onClick={() => setViewMode('explanation')}
              className={cn(
                "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2",
                viewMode === 'explanation' 
                  ? "bg-indigo-600 text-white shadow-lg" 
                  : "text-slate-500 hover:text-slate-300"
              )}
            >
              <BookOpen className="w-3 h-3" />
              Explanation Mode
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsFileExplorerOpen(!isFileExplorerOpen)}
            className={cn(
              "p-2 rounded-xl border transition-all flex items-center gap-2",
              isFileExplorerOpen ? "bg-slate-800 border-slate-700 text-white" : "bg-slate-950 border-slate-800 text-slate-500 hover:text-white"
            )}
            title={isFileExplorerOpen ? "Close Files" : "Open Files"}
          >
            {isFileExplorerOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            <span className="text-[10px] font-black uppercase tracking-widest hidden md:inline">Files</span>
          </button>
          <button 
            onClick={() => setIsChatOpen(!isChatOpen)}
            className={cn(
              "p-2 rounded-xl border transition-all flex items-center gap-2",
              isChatOpen ? "bg-indigo-600 border-indigo-500 text-white" : "bg-slate-950 border-slate-800 text-slate-500 hover:text-white"
            )}
            title={isChatOpen ? "Close AI Tutor" : "Open AI Tutor"}
          >
            <MessageSquare className="w-4 h-4" />
            <span className="text-[10px] font-black uppercase tracking-widest hidden md:inline">AI Tutor</span>
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden relative bg-slate-950">
        {/* Left Sidebar: File Explorer */}
        <AnimatePresence initial={false}>
          {isFileExplorerOpen && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="border-r border-slate-800 bg-slate-900/30 overflow-hidden flex-shrink-0"
            >
              <div className="w-[280px] h-full">
                <FileExplorer 
                  files={analysis.files || []}
                  selectedFile={selectedFile}
                  onFileSelect={(file) => {
                    setSelectedFile(file);
                    // When a file is selected, update the breakdown
                    const breakdown = analysis.understandCode.fileBreakdowns?.find(b => b.file === file.path);
                    setActiveBreakdown(breakdown || null);
                    setActiveChunk(undefined);
                  }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden relative bg-slate-950">
          <AnimatePresence mode="wait">
            {viewMode === 'global' ? (
              <motion.div
                key="global-view"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="h-full overflow-y-auto p-12 custom-scrollbar"
              >
                <div className="max-w-5xl mx-auto space-y-12">
                  <div className="space-y-4">
                    <h2 className="text-3xl font-black text-white uppercase tracking-tighter">Project Understanding Hub</h2>
                    <p className="text-lg text-slate-400 leading-relaxed max-w-3xl">
                      {analysis.understandCode.overview}
                    </p>
                  </div>

                  {analysis.understandCode.projectOwnerSummary && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="p-10 rounded-[3rem] bg-gradient-to-br from-indigo-600/20 to-purple-600/20 border border-indigo-500/30 shadow-2xl relative overflow-hidden group"
                    >
                      <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                        <ShieldCheck className="w-32 h-32 text-white" />
                      </div>
                      <div className="relative z-10">
                        <div className="flex items-center gap-4 mb-6">
                          <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/40">
                            <BookOpen className="w-6 h-6 text-white" />
                          </div>
                          <div>
                            <h3 className="text-2xl font-black text-white tracking-tight">Project Owner's Executive Summary</h3>
                            <p className="text-xs text-indigo-400 font-bold uppercase tracking-widest">Core Business Logic & System Value</p>
                          </div>
                        </div>
                        <p className="text-lg text-slate-200 leading-relaxed font-medium italic">
                          "{analysis.understandCode.projectOwnerSummary}"
                        </p>
                      </div>
                    </motion.div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="glass-panel p-8">
                      <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                        <Database className="w-5 h-5 text-indigo-400" />
                        System Logic
                      </h3>
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Working Mechanism</h4>
                          <p className="text-sm text-slate-300 leading-relaxed">{analysis.understandCode.globalLogic.workingMechanism}</p>
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Data Flow</h4>
                          <p className="text-sm text-slate-300 leading-relaxed">{analysis.understandCode.globalLogic.dataFlow}</p>
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Frontend-Backend Connection</h4>
                          <p className="text-sm text-slate-300 leading-relaxed">{analysis.understandCode.globalLogic.connection}</p>
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Authentication</h4>
                          <p className="text-sm text-slate-300 leading-relaxed">{analysis.understandCode.globalLogic.authentication}</p>
                        </div>
                      </div>
                    </div>

                    <div className="glass-panel p-8">
                      <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                        <Cpu className="w-5 h-5 text-indigo-400" />
                        Logic Engines & States
                      </h3>
                      <div className="space-y-6">
                        <div>
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Main Logic Engines</h4>
                          <div className="flex flex-wrap gap-2">
                            {analysis.understandCode.globalLogic.mainLogicEngines?.map((engine, i) => (
                              <span key={i} className="px-3 py-1 bg-indigo-500/10 rounded-full text-[10px] font-bold text-indigo-400 border border-indigo-500/20">{engine}</span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Important States</h4>
                          <div className="flex flex-wrap gap-2">
                            {analysis.understandCode.globalLogic.importantStates?.map((state, i) => (
                              <span key={i} className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold text-slate-400 border border-white/10">{state}</span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Triggers</h4>
                          <div className="flex flex-wrap gap-2">
                            {analysis.understandCode.globalLogic.triggers?.map((trigger, i) => (
                              <span key={i} className="px-3 py-1 bg-amber-500/10 rounded-full text-[10px] font-bold text-amber-400 border border-amber-500/20">{trigger}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="glass-panel p-8">
                    <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                      <AlertCircle className="w-5 h-5 text-rose-400" />
                      Deep Understanding & Pain Points
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {analysis.painPoints?.map((point, i) => (
                        <div key={i} className="p-5 rounded-2xl bg-rose-500/5 border border-rose-500/10 hover:bg-rose-500/10 transition-all">
                          <h4 className="font-bold text-rose-400 mb-2">{point.title}</h4>
                          <p className="text-xs text-slate-400 leading-relaxed mb-3">{point.description}</p>
                          <div className="p-3 bg-rose-500/10 rounded-xl">
                            <p className="text-[10px] font-bold text-rose-300 uppercase tracking-widest mb-1">Why it's tricky:</p>
                            <p className="text-[11px] text-rose-200/70 italic">{point.whyTricky}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="glass-panel p-8">
                    <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3">
                      <Terminal className="w-5 h-5 text-indigo-400" />
                      Deployment & Setup
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                      <div>
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Required Services</h4>
                        <div className="flex flex-wrap gap-2">
                          {analysis.understandCode.deployment.requiredServices.map((s, i) => (
                            <span key={i} className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold text-indigo-400 border border-white/10">{s}</span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Build Commands</h4>
                        <div className="space-y-2">
                          {analysis.understandCode.deployment.buildCommands.map((c, i) => (
                            <code key={i} className="block p-2 bg-slate-900 rounded-lg text-[10px] text-emerald-400">$ {c}</code>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Run Commands</h4>
                        <div className="space-y-2">
                          {analysis.understandCode.deployment.runCommands.map((c, i) => (
                            <code key={i} className="block p-2 bg-slate-900 rounded-lg text-[10px] text-blue-400">$ {c}</code>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-center pt-8">
                    <button 
                      onClick={() => setViewMode('file')}
                      className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black uppercase tracking-widest rounded-2xl transition-all shadow-2xl shadow-indigo-600/40 flex items-center gap-3"
                    >
                      <FileCode className="w-5 h-5" />
                      Start Exploring Files
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : viewMode === 'file' ? (
              <motion.div
                key="file-view"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full flex flex-col"
              >
                {selectedFile ? (
                  <div className="h-full flex flex-col relative">
                    <CodeViewer 
                      file={selectedFile}
                      activeChunk={activeChunk}
                    />
                    {viewMode === 'file' && activeBreakdown && (
                      <div className="absolute bottom-12 right-6">
                        <button 
                          onClick={() => setViewMode('explanation')}
                          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase rounded-xl transition-all flex items-center gap-2 shadow-2xl shadow-indigo-600/40 ring-1 ring-white/20"
                        >
                          <BookOpen className="w-4 h-4" />
                          View Explanation
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-500 space-y-4">
                    <div className="w-20 h-20 rounded-[2rem] bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                      <Sparkles className="w-10 h-10 text-indigo-400" />
                    </div>
                    <div className="max-w-md">
                      <h3 className="text-xl font-black text-white uppercase tracking-widest mb-2">Select a File to Learn</h3>
                      <p className="text-sm text-slate-400 leading-relaxed">
                        Choose any file from the project explorer to see a detailed breakdown of its logic, purpose, and how it works.
                      </p>
                      <div className="mt-8 grid grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-left">
                          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-3">
                            <Zap className="w-4 h-4 text-emerald-400" />
                          </div>
                          <h4 className="text-[10px] font-black text-white uppercase tracking-widest mb-1">Step 1</h4>
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest">Select a file</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-left">
                          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-3">
                            <BookOpen className="w-4 h-4 text-indigo-400" />
                          </div>
                          <h4 className="text-[10px] font-black text-white uppercase tracking-widest mb-1">Step 2</h4>
                          <p className="text-[10px] text-slate-500 uppercase tracking-widest">Read explanation</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="explanation-view"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full"
              >
                {activeBreakdown ? (
                  <CodeBreakdown 
                    breakdown={activeBreakdown}
                    activeChunk={activeChunk}
                    onChunkSelect={(chunk) => {
                      setActiveChunk(chunk);
                    }}
                    onAskQuestion={handleAskQuestion}
                  />
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-6 p-12 text-center">
                    <div className="w-20 h-20 rounded-[2rem] bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                      <Sparkles className="w-10 h-10 text-indigo-400" />
                    </div>
                    <div className="max-w-md">
                      <h3 className="text-xl font-black text-white uppercase tracking-widest mb-2">No Explanation Available</h3>
                      <p className="text-sm text-slate-400 leading-relaxed">
                        We don't have a pre-generated breakdown for this file. You can ask the AI Tutor to explain it for you!
                      </p>
                      <button 
                        onClick={() => handleAskQuestion(`Can you explain the file ${selectedFile?.path} to me?`)}
                        className="mt-6 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase rounded-xl transition-all flex items-center gap-2 mx-auto"
                      >
                        <Zap className="w-4 h-4" />
                        Generate AI Explanation
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Sidebar: AI Chat */}
        <AnimatePresence initial={false}>
          {isChatOpen && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 350, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="border-l border-slate-800 bg-slate-900/30 overflow-hidden flex-shrink-0"
            >
              <div className="w-[350px] h-full">
                <ChatPanel 
                  analysis={analysis}
                  selectedModel="gemini-3-flash-preview"
                  messages={chatMessages}
                  setMessages={setChatMessages}
                  onClose={() => setIsChatOpen(false)}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
