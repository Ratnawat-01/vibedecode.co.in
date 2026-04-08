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
  ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { AnalysisResult, ProjectFile } from '../../types';
import { cn } from '../../lib/utils';
import { useAuth } from '../../lib/AuthContext';
import { toast } from 'sonner';
import { performGeminiChat } from '../../services/gemini';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: number;
}

interface ChatPanelProps {
  analysis: AnalysisResult;
  selectedModel: string;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  onClose?: () => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ 
  analysis,
  selectedModel,
  messages,
  setMessages,
  onClose
}) => {
  const { user, dbUser, refreshUser, token } = useAuth();
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isFreeUser = dbUser?.plan_type === 'free';
  const chatCount = dbUser?.chat_questions_today || 0;

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (text: string = input) => {
    if (!text.trim() || isLoading || (isFreeUser && chatCount >= 2)) return;

    const userMessage: Message = {
      role: 'user',
      content: text,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      let assistantResponse: string;

      if (selectedModel.startsWith('gemini')) {
        console.log(`[Chat] Using Frontend Gemini (${selectedModel})`);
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
        console.log(`[Chat] Using Backend Chat (${selectedModel})`);
        const response = await fetch('/api/v1/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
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
      
      if (isFreeUser) {
        await refreshUser();
      }
    } catch (error: any) {
      console.error('Chat error:', error);
      toast.error(error.message || 'Failed to send message');
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I'm sorry, I encountered an error. Please try again.",
        timestamp: Date.now()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-900/50 border-l border-slate-800">
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-indigo-400" />
          <h3 className="text-xs font-black text-white uppercase tracking-widest">Chat with AI</h3>
        </div>
        {onClose && (
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-white transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50">
            <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center">
              <Bot className="w-6 h-6 text-slate-500" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Ask anything about the code</p>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">AI Tutor is ready</p>
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={cn(
            "flex gap-3",
            msg.role === 'user' ? "flex-row-reverse" : "flex-row"
          )}>
            <div className={cn(
              "w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0",
              msg.role === 'user' ? "bg-indigo-600" : "bg-slate-800"
            )}>
              {msg.role === 'user' ? <UserIcon className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-indigo-400" />}
            </div>
            <div className={cn(
              "max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed",
              msg.role === 'user' ? "bg-indigo-600/10 text-indigo-100 border border-indigo-500/20" : "bg-slate-800/50 text-slate-300 border border-slate-700/50"
            )}>
              <div className="prose prose-invert prose-xs max-w-none">
                <ReactMarkdown>
                  {msg.content}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center flex-shrink-0">
              <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
            </div>
            <div className="bg-slate-800/50 p-3 rounded-2xl border border-slate-700/50">
              <div className="flex gap-1">
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-slate-800 bg-slate-900/80">
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
          className="relative"
        >
          <input 
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-4 pr-12 py-3 text-xs text-white focus:outline-none focus:border-indigo-500 transition-all"
          />
          <button 
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white rounded-lg transition-all"
          >
            <Send className="w-3 h-3" />
          </button>
        </form>
        {isFreeUser && (
          <p className="text-[9px] text-slate-500 mt-2 text-center uppercase tracking-widest font-bold">
            {2 - chatCount} free questions left today
          </p>
        )}
      </div>
    </div>
  );
};
