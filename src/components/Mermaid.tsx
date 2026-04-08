import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { Maximize2, Copy, Check, X, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';

mermaid.initialize({
  startOnLoad: true,
  theme: 'base',
  securityLevel: 'loose',
  fontFamily: 'Inter',
  themeVariables: {
    primaryColor: '#1e1b4b',
    primaryTextColor: '#f8fafc',
    primaryBorderColor: '#6366f1',
    lineColor: '#818cf8',
    secondaryColor: '#312e81',
    tertiaryColor: '#0f172a',
    mainBkg: '#0f172a',
    nodeBorder: '#4f46e5',
    nodeTextColor: '#f8fafc',
    edgeLabelBackground: '#1e1b4b',
    clusterBkg: '#1e1b4b',
    clusterBorder: '#4f46e5',
    defaultLinkColor: '#6366f1',
    titleColor: '#818cf8',
    fontFamily: 'Inter',
    fontSize: '14px',
  }
});

interface MermaidProps {
  chart: string;
  id: string;
}

export const Mermaid: React.FC<MermaidProps> = ({ chart, id }) => {
  const ref = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const [isMaximized, setIsMaximized] = useState(false);
  const [copied, setCopied] = useState(false);

  const renderChart = async (containerRef: React.RefObject<HTMLDivElement>, chartId: string) => {
    if (containerRef.current && chart) {
      let cleanedChart = chart.trim();
      if (cleanedChart.startsWith('```')) {
        const lines = cleanedChart.split('\n');
        if (lines[0].startsWith('```')) lines.shift();
        if (lines[lines.length - 1].startsWith('```')) lines.pop();
        cleanedChart = lines.join('\n').trim();
      }

      const sanitizeMermaid = (chart: string) => {
        const lines = chart.split('\n');
        const nodeMap = new Map<string, string>();
        let nodeCounter = 0;

        return lines.map(line => {
          if (line.includes('[') || line.includes('(') || line.includes('{') || line.trim().match(/^(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram|erDiagram|gantt|pie|gitGraph)/i)) {
            return line;
          }
          return line.replace(/([a-zA-Z0-9_\-\.]+\.[a-zA-Z0-9]+)/g, (match) => {
            if (!nodeMap.has(match)) {
              nodeMap.set(match, `node${++nodeCounter}`);
            }
            const id = nodeMap.get(match);
            return `${id}["${match}"]`;
          });
        }).join('\n');
      };

      const finalChart = sanitizeMermaid(cleanedChart);
      containerRef.current.removeAttribute('data-processed');
      
      try {
        const { svg } = await mermaid.render(`${chartId}-svg`, finalChart);
        if (containerRef.current) {
          containerRef.current.innerHTML = svg;
          // Make SVG responsive and smaller
          const svgElement = containerRef.current.querySelector('svg');
          if (svgElement) {
            svgElement.style.maxWidth = '100%';
            svgElement.style.maxHeight = '400px';
            svgElement.style.height = 'auto';
            svgElement.style.display = 'block';
            svgElement.style.margin = '0 auto';
          }
        }
      } catch (err: any) {
        console.error("Mermaid render error:", err);
        if (containerRef.current) {
          containerRef.current.innerHTML = `<div class="text-rose-500 text-xs p-4 bg-rose-500/10 rounded-2xl border border-rose-500/20">
            <p class="font-bold mb-1">Diagram render error</p>
            <p class="font-mono opacity-70">${err.message || 'Unknown error'}</p>
          </div>`;
        }
      }
    }
  };

  useEffect(() => {
    renderChart(ref, id);
  }, [chart, id]);

  useEffect(() => {
    if (isMaximized) {
      renderChart(modalRef, `${id}-modal`);
      // For modal, we want it larger
      setTimeout(() => {
        if (modalRef.current) {
          const svgElement = modalRef.current.querySelector('svg');
          if (svgElement) {
            svgElement.style.maxHeight = '80vh';
          }
        }
      }, 100);
    }
  }, [isMaximized, chart, id]);

  const handleCopy = () => {
    navigator.clipboard.writeText(chart);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <div className="group relative">
        <div className="absolute top-4 right-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all z-10">
          <button
            onClick={handleCopy}
            className="p-2 bg-slate-900/80 hover:bg-indigo-600 rounded-lg border border-white/10 text-slate-400 hover:text-white transition-all backdrop-blur-md"
            title="Copy Mermaid Code"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setIsMaximized(true)}
            className="p-2 bg-slate-900/80 hover:bg-indigo-600 rounded-lg border border-white/10 text-slate-400 hover:text-white transition-all backdrop-blur-md"
            title="Maximize"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
        
        <div 
          ref={ref} 
          className="mermaid-container overflow-hidden p-4 bg-slate-950/40 backdrop-blur-sm rounded-[2rem] border border-white/5 shadow-2xl min-h-[150px] flex items-center justify-center"
        />
      </div>

      <AnimatePresence>
        {isMaximized && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[999] flex items-center justify-center p-4 md:p-10 bg-slate-950/90 backdrop-blur-xl"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full h-full max-w-7xl bg-slate-900 rounded-[3rem] border border-white/10 shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-white/5 flex items-center justify-between bg-slate-900/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
                    <Maximize2 className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-white">Diagram View</h3>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-sm font-bold text-slate-300 transition-all"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied' : 'Copy Code'}
                  </button>
                  <button
                    onClick={() => setIsMaximized(false)}
                    className="p-2 bg-white/5 hover:bg-rose-500 rounded-xl text-slate-400 hover:text-white transition-all"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>
              
              <div className="flex-1 overflow-auto p-10 flex items-center justify-center">
                <div ref={modalRef} className="w-full h-full flex items-center justify-center" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
