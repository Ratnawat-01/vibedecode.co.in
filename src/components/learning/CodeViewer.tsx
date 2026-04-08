import React, { useEffect, useRef } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { ProjectFile, CodeChunk } from '../../types';
import { FileCode, Terminal, Copy, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

interface CodeViewerProps {
  file: ProjectFile;
  activeChunk?: CodeChunk;
  onLineClick?: (line: number) => void;
}

export const CodeViewer: React.FC<CodeViewerProps> = ({ file, activeChunk, onLineClick }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = React.useState(false);

  useEffect(() => {
    if (activeChunk && scrollRef.current) {
      const lineElement = document.getElementById(`line-${activeChunk.startLine}`);
      if (lineElement) {
        lineElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [activeChunk]);

  const handleCopy = () => {
    navigator.clipboard.writeText(file.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getLanguage = (path: string) => {
    const ext = path.split('.').pop()?.toLowerCase();
    if (ext === 'js' || ext === 'jsx') return 'javascript';
    if (ext === 'ts' || ext === 'tsx') return 'typescript';
    if (ext === 'css') return 'css';
    if (ext === 'html') return 'html';
    if (ext === 'json') return 'json';
    return 'text';
  };

  return (
    <div className="h-full flex flex-col bg-[#0d1117] overflow-hidden relative">
      <div className="flex items-center justify-between px-6 py-3 bg-[#161b22] border-b border-slate-800/50">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 rounded-lg bg-slate-800 flex items-center justify-center">
            <FileCode className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{file.path}</span>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleCopy}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-white transition-all"
            title="Copy Code"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
      
      <div ref={scrollRef} className="flex-1 overflow-auto scrollbar-hide relative">
        <SyntaxHighlighter
          language={getLanguage(file.path)}
          style={vscDarkPlus}
          showLineNumbers={true}
          wrapLines={true}
          lineNumberStyle={{ 
            minWidth: '3.5em', 
            paddingRight: '1.5em', 
            color: '#484f58', 
            textAlign: 'right', 
            userSelect: 'none',
            fontSize: '11px',
            fontFamily: 'JetBrains Mono, monospace'
          }}
          customStyle={{
            margin: 0,
            padding: '1.5rem 0',
            fontSize: '13px',
            lineHeight: '1.6',
            background: 'transparent',
            fontFamily: '"JetBrains Mono", "Fira Code", monospace',
          }}
          lineProps={(lineNumber) => {
            const isHighlighted = activeChunk && lineNumber >= activeChunk.startLine && lineNumber <= activeChunk.endLine;
            return {
              id: `line-${lineNumber}`,
              className: cn(
                "block transition-all duration-300 border-l-4",
                isHighlighted 
                  ? "bg-indigo-500/10 border-indigo-500" 
                  : "border-transparent hover:bg-white/5"
              ),
              style: {
                cursor: 'pointer',
              },
              onClick: () => onLineClick?.(lineNumber)
            };
          }}
        >
          {file.content}
        </SyntaxHighlighter>
      </div>

      <div className="px-6 py-2 bg-[#161b22] border-t border-slate-800/50 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Terminal className="w-3 h-3 text-slate-500" />
            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{getLanguage(file.path)}</span>
          </div>
          <div className="h-3 w-px bg-slate-800" />
          <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">UTF-8</span>
        </div>
        {activeChunk && (
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Active Chunk:</span>
            <span className="text-[9px] font-bold text-white uppercase tracking-widest bg-indigo-600 px-2 py-0.5 rounded">{activeChunk.title}</span>
          </div>
        )}
      </div>
    </div>
  );
};
