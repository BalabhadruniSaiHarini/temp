import React from "react";
import { AnalysisResult } from "../types";
import { Icons } from "./Icon";

interface AnalysisPanelProps {
  result: AnalysisResult | null;
  isLoading: boolean;
  onAnalyze: () => void;
  error?: string | null;
}

export const AnalysisPanel: React.FC<AnalysisPanelProps> = ({
  result,
  isLoading,
  onAnalyze,
  error
}) => {
  if (!result && !isLoading && !error) {
    return (
      <div className="h-full flex flex-col justify-center items-center text-center text-gray-300 px-6">
        <h2 className="text-lg font-semibold mb-2 flex items-center gap-2">
          <Icons.Zap className="w-5 h-5 text-blue-400" />
          Ready to Analyze
        </h2>
        <p className="text-sm text-gray-400 mb-4">
          Let the AI code tutor explain your errors, suggest fixes, and show corrected code.
        </p>
        <button
          onClick={onAnalyze}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded text-sm"
        >
          <Icons.Play className="w-4 h-4" />
          Run Analysis
        </button>
      </div>
    );
  }

  if (error && !isLoading) {
    return (
      <div className="h-full flex flex-col justify-center items-center text-center text-gray-300 px-6">
        <h2 className="text-lg font-semibold mb-2 flex items-center gap-2">
          <Icons.Alert className="w-5 h-5 text-amber-400" />
          Analysis Error
        </h2>
        <p className="text-sm text-gray-400 mb-4 whitespace-pre-wrap">{error}</p>
        <div className="flex gap-2">
          <button
            onClick={onAnalyze}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded text-sm"
          >
            Retry
          </button>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(error).catch(() => {});
              alert('Error copied to clipboard');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded text-sm"
          >
            Copy Error
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col border-l border-gray-800 bg-[#0d1117] text-gray-100">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <Icons.Layout className="w-4 h-4 text-blue-400" />
          <span className="font-semibold text-sm">AI Tutor Insight</span>
        </div>
        <button
          onClick={onAnalyze}
          disabled={isLoading}
          className="inline-flex items-center gap-1 px-3 py-1 rounded text-xs border border-gray-700 hover:border-blue-500 disabled:opacity-60"
        >
          {isLoading ? (
            <>
              <span className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Icons.Zap className="w-3 h-3 text-blue-400" />
              Re-run
            </>
          )}
        </button>
      </div>

      {isLoading || !result ? (
        <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
          {isLoading ? "Analyzing your code..." : "No analysis yet."}
        </div>
      ) : (
        <div className="flex-1 overflow-auto p-4 space-y-4 text-sm">
          {/* 1. Error summary */}
          <section>
            <h3 className="flex items-center gap-2 font-semibold text-red-400 text-xs uppercase tracking-wide mb-1">
              <Icons.Alert className="w-3 h-3" />
              Error Summary
            </h3>
            <p className="text-gray-200 text-xs leading-snug max-h-24 overflow-auto whitespace-pre-line">
              {result.errorSummary}
            </p>

          </section>

          {/* 2. Suggested fix (text) */}
          <section>
            <h3 className="flex items-center gap-2 font-semibold text-amber-400 text-xs uppercase tracking-wide mb-1">
              <Icons.Check className="w-3 h-3" />
              Suggested Fix
            </h3>
            <p className="text-gray-200 whitespace-pre-line">
              {result.suggestedFix}
            </p>
          </section>

          {/* 3. Fixed code */}
          <section>
            <h3 className="flex items-center gap-2 font-semibold text-emerald-400 text-xs uppercase tracking-wide mb-1">
              <Icons.Code className="w-3 h-3" />
              Fixed Code
            </h3>
            <pre className="bg-[#0b1020] border border-gray-800 rounded p-2 text-[11px] max-h-40 overflow-auto text-gray-100">
              <code>{result.fixedCode}</code>
            </pre>

          </section>
        
          {/* 4. Explanation */}
          <section>
            <h3 className="flex items-center gap-2 font-semibold text-blue-400 text-xs uppercase tracking-wide mb-1">
              <Icons.Info className="w-3 h-3" />
              Why This Works
            </h3>
            <p className="text-gray-200 whitespace-pre-line">
              {result.explanation}
            </p>
          </section>

          {/* Optional issues list for line highlights */}
          {result.issues && result.issues.length > 0 && (
            <section>
              <h3 className="flex items-center gap-2 font-semibold text-xs uppercase tracking-wide mb-1 text-gray-300">
                <Icons.Alert className="w-3 h-3 text-yellow-400" />
                Detected Issues ({result.issues.length})
              </h3>
              <div className="space-y-2">
                {result.issues.map((issue, idx) => (
                  <div
                    key={idx}
                    className="border border-gray-800 rounded px-2 py-1.5 bg-[#111827]"
                  >
                    <div className="flex items-center justify-between text-xs mb-0.5">
                      <span className="text-gray-400">Ln {issue.line}</span>
                      <span className="uppercase text-[10px] text-amber-300">
                        {issue.severity}
                      </span>
                    </div>
                    <p className="text-gray-200 text-xs">{issue.message}</p>
                    {issue.suggestion && (
                      <p className="text-[11px] text-gray-400 mt-1">
                        <span className="font-semibold text-gray-300">
                          Fix:
                        </span>{" "}
                        {issue.suggestion}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Optional best practices */}
          {result.bestPractices && result.bestPractices.length > 0 && (
            <section>
              <h3 className="flex items-center gap-2 font-semibold text-xs uppercase tracking-wide mb-1 text-gray-300">
                <Icons.Check className="w-3 h-3 text-emerald-400" />
                Best Practices
              </h3>
              <ul className="list-disc list-inside space-y-1 text-gray-200 text-xs">
                {result.bestPractices.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
