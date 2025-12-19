import React, { useState, useEffect, useRef } from 'react';
import { CodeIssue } from '../types';
import { Icons } from "./Icon";


interface CodeEditorProps {
  code: string;
  language: string;
  onChange: (newCode: string) => void;
  issues?: CodeIssue[];
  fontSize?: number;
}

interface CodeEditorProps {
  code: string;
  language: string;
  onChange: (newCode: string) => void;
  issues?: CodeIssue[];
  fontSize?: number;
  onRun?: () => void; // new
}

export const CodeEditor: React.FC<CodeEditorProps> = ({ 
  code, 
  language, 
  onChange, 
  issues = [],
  fontSize = 14,
  onRun
}) => {
  const [lines, setLines] = useState<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const linesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLines(code.split('\n'));
  }, [code]);

  const handleScroll = () => {
    if (textareaRef.current && linesRef.current) {
      linesRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const getSeverityColor = (lineNum: number) => {
    const issue = issues.find(i => i.line === lineNum);
    if (!issue) return '';
    switch (issue.severity) {
      case 'critical': return 'bg-red-500/20';
      case 'warning': return 'bg-yellow-500/20';
      case 'info': return 'bg-blue-500/20';
      default: return '';
    }
  };

  return (
    <div className="relative flex h-full font-mono bg-[#0d1117] text-gray-300 overflow-hidden" style={{ fontSize: `${fontSize}px` }}>
      {/* Line Numbers & Decorations */}
      <div 
        ref={linesRef}
        className="bg-[#0d1117] text-gray-600 text-right pr-3 pt-4 select-none border-r border-gray-800 overflow-hidden"
        style={{ minWidth: '3.5rem' }}
      >
        {lines.map((_, i) => {
          const lineNum = i + 1;
          const issue = issues.find(iss => iss.line === lineNum);
          
          return (
            <div key={i} className={`relative px-1 ${getSeverityColor(lineNum)}`} style={{ height: '1.5em', lineHeight: '1.5em' }}>
              {issue && (
                <div className={`absolute left-1 top-1.5 w-1.5 h-1.5 rounded-full ${
                  issue.severity === 'critical' ? 'bg-red-500' : 
                  issue.severity === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'
                }`} />
              )}
              {lineNum}
            </div>
          );
        })}
        
      </div>

      {/* Editor Area */}
      <textarea
        ref={textareaRef}
        value={code}
        onChange={(e) => onChange(e.target.value)}
        onScroll={handleScroll}
        spellCheck={false}
        className="flex-1 w-full h-full bg-transparent p-4 pt-4 outline-none resize-none text-gray-200 selection:bg-blue-500/30"
        style={{ 
          tabSize: 2,
          lineHeight: '1.5em'
        }}
      />

      {/* Language Badge */}
      <div className="absolute bottom-4 right-6 pointer-events-none opacity-50 z-10">
        <span className="text-xs uppercase font-bold tracking-widest text-gray-500 bg-gray-800 px-2 py-1 rounded">
          {language}
        </span>
        {onRun && (
          <button
            onClick={onRun}
            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded bg-emerald-600 hover:bg-emerald-500 text-white"
          >
            <Icons.Play className="w-3 h-3" />
            Run
          </button>
        )}

      </div>
    </div>
    
  );
};
