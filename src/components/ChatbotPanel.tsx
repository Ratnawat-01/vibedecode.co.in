import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Bot, 
  User as UserIcon, 
  Loader2, 
  X, 
  MessageSquare, 
  Sparkles,
  ChevronRight,
  AlertCircle,
  Lock,
  Maximize
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { AnalysisResult, ProjectFile } from '../types';
import { cn } from '../lib/utils';
import { useAuth } from '../lib/AuthContext';
import { toast } from 'sonner';
import { performGeminiChat } from '../services/gemini';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: number;
}

interface ChatbotPanelProps {
  isOpen: boolean;
  onClose: () => void;
  analysis: AnalysisResult;
  selectedModel: string;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  width: number;
  onWidthChange: (width: number) => void;
}

const SUGGESTED_PROMPTS = [
  "Explain the core logic of this project.",
  "What are the main entry points?",
  "How does authentication work here?",
  "Suggest 3 improvements for the code.",
  "Where are the most likely bugs?",
  "Explain the data flow in simple terms."
];

export const ChatbotPanel: React.FC<ChatbotPanelProps> = ({ 
  isOpen, 
  onClose, 
  analysis,
  selectedModel,
  messages,
  setMessages,
  width,
  onWidthChange
}) => {
  const { user, dbUser, refreshUser, token } = useAuth();
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [encryptionPassword, setEncryptionPassword] = useState('');
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [isResizing, setIsResizing] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isFreeUser = dbUser?.plan_type === 'free';
  const chatCount = dbUser?.chat_questions_today || 0;
  const hasReachedLimit = isFreeUser && chatCount >= 2;

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  const stopResizing = () => {
    setIsResizing(false);
  };

  const resize = (e: MouseEvent) => {
    if (isResizing) {
      const newWidth = window.innerWidth - e.clientX;
      if (newWidth >= 320 && newWidth <= window.innerWidth * 0.8) {
        onWidthChange(newWidth);
      }
    }
  };

  useEffect(() => {
    if (isResizing) {
      window.addEventListener('mousemove', resize);
      window.addEventListener('mouseup', stopResizing);
    } else {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    }
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [isResizing]);

  const toggleMaximize = () => {
    if (isMaximized) {
      onWidthChange(400);
    } else {
      onWidthChange(window.innerWidth * 0.8);
    }
    setIsMaximized(!isMaximized);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (text: string = input, skipAddingToMessages = false) => {
    if (!text.trim() || isLoading || (isFreeUser && chatCount >= 2)) return;

    const userMessage: Message = {
      role: 'user',
      content: text,
      timestamp: Date.now()
    };

    if (!skipAddingToMessages) {
      setMessages(prev => [...prev, userMessage]);
    }
    
    setInput('');
    setIsLoading(true);
    setPendingMessage(text);

    try {
      let assistantResponse: string;

      if (selectedModel.startsWith('gemini')) {
        console.log(`[Chatbot] Using Frontend Gemini (${selectedModel})`);
        assistantResponse = await performGeminiChat(
          [...messages, userMessage],
          {
            analysis: {
              summary: analysis.summary,
              architecture: analysis.architecture,
              features: analysis.features,
              understandCode: analysis.understandCode,
              painPoints: analysis.painPoints,
              securityTips: analysis.securityTips,
              hostingRoadmap: analysis.hostingRoadmap,
              handover: analysis.handover
            },
            files: analysis.files?.slice(0, 50) || []
          },
          selectedModel
        );
      } else {
        console.log(`[Chatbot] Using Backend Chat (${selectedModel})`);
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        };

        if (encryptionPassword) {
          headers['x-encryption-password'] = encryptionPassword;
        }

        const response = await fetch('/api/v1/chat', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model: selectedModel,
            messages: [...messages, userMessage].map(m => ({ role: m.role, content: m.content })),
            projectContext: {
              analysis: {
                summary: analysis.summary,
                architecture: analysis.architecture,
                features: analysis.features,
                understandCode: analysis.understandCode,
                painPoints: analysis.painPoints,
                securityTips: analysis.securityTips,
                hostingRoadmap: analysis.hostingRoadmap,
                handover: analysis.handover
              },
              files: analysis.files?.slice(0, 50) || []
            }
          })
        });

        const data = await response.json();

        if (!response.ok) {
          if (data.error === 'PASSWORD_REQUIRED') {
            setShowPasswordInput(true);
            // Remove the user message since it failed and we'll retry
            setMessages(prev => prev.slice(0, -1));
            setInput(text);
            setIsLoading(false);
            return;
          }
          if (data.error === 'INVALID_PASSWORD') {
            toast.error('Incorrect encryption password');
            setEncryptionPassword('');
            setShowPasswordInput(true);
            setMessages(prev => prev.slice(0, -1));
            setInput(text);
            setIsLoading(false);
            return;
          }
          if (data.error === 'FREE_LIMIT_REACHED') {
            toast.error(data.message);
            setMessages(prev => prev.slice(0, -1));
            setIsLoading(false);
            await refreshUser();
            return;
          }
          if (data.error?.includes('INVALID_API_KEY')) {
            toast.error('Invalid Gemini API key. Please check your settings.');
            setMessages(prev => prev.slice(0, -1));
            setInput(text);
            setIsLoading(false);
            return;
          }
          throw new Error(data.error || 'Failed to get response');
        }
        assistantResponse = data.response;
      }

      const assistantMessage: Message = {
        role: 'assistant',
        content: assistantResponse,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, assistantMessage]);
      setPendingMessage(null);
      setShowPasswordInput(false);
      
      if (isFreeUser) {
        await refreshUser();
      }
    } catch (error: any) {
      console.error('Chat error:', error);
      toast.error(error.message || 'Failed to send message');
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I'm sorry, I encountered an error while processing your request. Please try again.",
        timestamp: Date.now()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    scrollToBottom();
    
    // Auto-trigger response if the last message is from user and we're not loading
    const lastMessage = messages[messages.length - 1];
    if (isOpen && lastMessage?.role === 'user' && !isLoading) {
      // Check if this message already has a response or is being processed
      const userMessages = messages.filter(m => m.role === 'user');
      const assistantMessages = messages.filter(m => m.role === 'assistant');
      
      if (userMessages.length > assistantMessages.length && !pendingMessage) {
        handleSend(lastMessage.content, true);
      }
    }
  }, [messages, isOpen, isLoading]);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (encryptionPassword && pendingMessage) {
      handleSend(pendingMessage);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          style={{ width: `${width}px` }}
          className="fixed top-0 right-0 h-full bg-slate-950/95 backdrop-blur-2xl border-l border-white/10 z-50 flex flex-col shadow-2xl"
        >
          {/* Resize Handle */}
          <div 
            onMouseDown={startResizing}
            className="absolute left-0 top-0 w-1 h-full cursor-ew-resize hover:bg-indigo-500/50 transition-colors z-[60]"
          />
          {/* Header */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between bg-slate-900/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm">Project Assistant</h3>
                <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest">Context Aware</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={toggleMaximize}
                className="p-2 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
                title={isMaximized ? "Restore Size" : "Maximize"}
              >
                <Maximize className="w-5 h-5" />
              </button>
              <button 
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
            {messages.length === 0 && (
              <div className="space-y-6">
                <div className="p-6 rounded-2xl bg-indigo-500/5 border border-indigo-500/10">
                  <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-widest mb-3">
                    <Sparkles className="w-4 h-4" />
                    Welcome
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    I'm your project-aware assistant. I've analyzed <span className="text-white font-bold">{analysis.files?.length || 0} files</span> and I'm ready to answer any questions about the code, logic, or architecture.
                  </p>
                </div>

                <div className="space-y-3">
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest px-2">Suggested Questions</p>
                  <div className="grid grid-cols-1 gap-2">
                    {SUGGESTED_PROMPTS.map((prompt, i) => (
                      <button
                        key={i}
                        onClick={() => handleSend(prompt)}
                        className="text-left p-3 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/10 transition-all text-xs text-slate-400 hover:text-white flex items-center justify-between group"
                      >
                        {prompt}
                        <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {messages.map((message, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex gap-3",
                  message.role === 'user' ? "flex-row-reverse" : "flex-row"
                )}
              >
                <div className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                  message.role === 'user' ? "bg-indigo-600" : "bg-slate-800"
                )}>
                  {message.role === 'user' ? <UserIcon className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-indigo-400" />}
                </div>
                <div className={cn(
                  "max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed",
                  message.role === 'user' 
                    ? "bg-indigo-600/10 border border-indigo-600/20 text-slate-200" 
                    : "bg-white/5 border border-white/10 text-slate-300"
                )}>
                  <div className="markdown-body prose prose-invert prose-sm max-w-none">
                    <ReactMarkdown>
                      {message.content}
                    </ReactMarkdown>
                  </div>
                </div>
              </motion.div>
            ))}
            {isLoading && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3"
              >
                <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="bg-white/5 border border-white/10 p-4 rounded-2xl flex items-center gap-3">
                  <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                  <span className="text-xs text-slate-500 font-medium animate-pulse">Thinking...</span>
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-6 border-t border-white/10 bg-slate-900/50">
            {showPasswordInput ? (
              <form onSubmit={handlePasswordSubmit} className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-widest">
                  <Lock className="w-4 h-4" />
                  Encryption Password Required
                </div>
                <p className="text-[11px] text-slate-400">
                  Your API key is password protected. Please enter your password to continue.
                </p>
                <input
                  type="password"
                  value={encryptionPassword}
                  onChange={(e) => setEncryptionPassword(e.target.value)}
                  placeholder="Enter password..."
                  className="w-full bg-slate-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500/50"
                  autoFocus
                />
                <div className="flex gap-2">
                  <button 
                    type="submit"
                    className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold uppercase tracking-widest rounded-lg transition-colors"
                  >
                    Confirm & Send
                  </button>
                  <button 
                    type="button"
                    onClick={() => setShowPasswordInput(false)}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-400 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : hasReachedLimit ? (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-widest">
                  <Lock className="w-4 h-4" />
                  Free Limit Reached
                </div>
                <p className="text-[11px] text-slate-400">
                  You've used your 2 free questions. Connect your own API key in settings to continue chatting without limits.
                </p>
                <button 
                  onClick={() => toast.info('Open settings to connect your API key')}
                  className="w-full py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-colors"
                >
                  Connect API Key
                </button>
              </div>
            ) : (
              <div className="relative">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Ask about the project..."
                  className="w-full bg-slate-950 border border-white/10 rounded-2xl px-4 py-3 pr-12 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50 transition-all resize-none h-24"
                />
                <button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || isLoading}
                  className="absolute bottom-3 right-3 p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all disabled:opacity-50 disabled:scale-95 active:scale-90"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="mt-3 flex items-center justify-between px-2">
              <p className="text-[10px] text-slate-600 font-medium">
                Using <span className="text-indigo-400">{selectedModel.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ')}</span>
              </p>
              {isFreeUser && (
                <p className="text-[10px] text-slate-600 font-medium">
                  {Math.max(0, 2 - chatCount)} free questions left
                </p>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
