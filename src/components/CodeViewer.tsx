import React from 'react';
import Editor from '@monaco-editor/react';
import { ProjectFile } from '../types';

interface CodeViewerProps {
  file: ProjectFile;
}

export const CodeViewer: React.FC<CodeViewerProps> = ({ file }) => {
  const language = file.type === 'js' ? 'javascript' : file.type === 'css' ? 'css' : 'html';

  return (
    <div className="h-full flex flex-col bg-[#1e1e1e] rounded-xl overflow-hidden border border-slate-800">
      <div className="px-4 py-2 bg-[#252526] border-bottom border-slate-800 flex items-center justify-between">
        <span className="text-xs font-mono text-slate-400">{file.path}</span>
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500/20 border border-red-500/40" />
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500/20 border border-amber-500/40" />
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/20 border border-emerald-500/40" />
        </div>
      </div>
      <div className="flex-1">
        <Editor
          height="100%"
          language={language}
          value={file.content}
          theme="vs-dark"
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontSize: 14,
            fontFamily: 'JetBrains Mono, monospace',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            padding: { top: 16 }
          }}
        />
      </div>
    </div>
  );
};
