import React from "react";

interface TerminalProps {
  output: string;
  onClear: () => void;
}

export const Terminal: React.FC<TerminalProps> = ({ output, onClear }) => {
  return (
    <div className="h-40 border-t border-gray-800 bg-black text-green-200 text-xs font-mono flex flex-col">
      <div className="flex items-center justify-between px-2 py-1 border-b border-gray-800">
        <span className="text-[11px] text-gray-400">TERMINAL</span>
        <button
          onClick={onClear}
          className="text-[11px] text-gray-400 hover:text-white"
        >
          Clear
        </button>
      </div>
      <pre className="flex-1 overflow-auto p-2 whitespace-pre-wrap">
        {output || "$ Ready. Click Run to execute Python code.\n"}
      </pre>
    </div>
  );
};
