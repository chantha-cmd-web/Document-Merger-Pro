import React, { useState } from "react";
import { Check, Copy, Download, FileCode, Play, AlertCircle } from "lucide-react";

interface VbaCodeDisplayProps {
  code: string;
}

export default function VbaCodeDisplay({ code }: VbaCodeDisplayProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text", err);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ExcelMergeMacro.bas";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Basic custom syntax highlighting for VBA
  const highlightVba = (vbaCode: string) => {
    const lines = vbaCode.split("\n");
    return lines.map((line, idx) => {
      // Comments
      if (line.trim().startsWith("'")) {
        return (
          <span key={idx} className="block text-emerald-600 dark:text-emerald-500 italic">
            {line}
          </span>
        );
      }

      // We'll highlight keywords inline by splitting words
      let renderedLine: React.ReactNode = line;
      const keywords = [
        "Sub ", "End Sub", "Dim ", "As ", "Workbook", "Worksheet", "Set ", "On Error ", "GoTo ", "Resume ", 
        "If ", "Then", "Else", "End If", "For ", "Each ", "In ", "Next ", "Do ", "While ", "Loop", "Call ",
        "Function", "End Function", "ByRef", "ByVal", "Long", "String", "Double", "Boolean", "Object", "Nothing", "With ", "End With", "Exit Sub"
      ];

      // Simple regex replacement representation
      // For presentation purposes, we can highlight common structures
      return (
        <span key={idx} className="block text-slate-800 dark:text-slate-100">
          {line.split(/(\s+)/).map((part, pIdx) => {
            const trimmed = part.trim();
            if (keywords.includes(trimmed) || keywords.includes(trimmed + " ")) {
              return <span key={pIdx} className="text-indigo-600 dark:text-indigo-400 font-semibold">{part}</span>;
            }
            if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
              return <span key={pIdx} className="text-amber-600 dark:text-amber-400">{part}</span>;
            }
            if (!isNaN(Number(trimmed)) && trimmed !== "") {
              return <span key={pIdx} className="text-sky-600 dark:text-sky-400">{part}</span>;
            }
            return <span key={pIdx}>{part}</span>;
          })}
        </span>
      );
    });
  };

  return (
    <div id="vba-code-display-panel" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded overflow-hidden shadow-sm flex flex-col h-full">
      {/* Header bar */}
      <div className="bg-slate-50 dark:bg-slate-950 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="bg-indigo-100 dark:bg-indigo-950 p-1.5 rounded text-indigo-600 dark:text-indigo-400">
            <FileCode size={18} />
          </div>
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-900 dark:text-white">Generated VBA Macro</h3>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-bold">Optimized, safe execution script</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase tracking-wider font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            title="Copy Code to Clipboard"
          >
            {copied ? (
              <>
                <Check size={12} className="text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy size={12} />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase tracking-wider font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded shadow-sm transition-colors"
            title="Download .bas VBA module file"
          >
            <Download size={12} />
            <span>Download .bas</span>
          </button>
        </div>
      </div>

      {/* Code viewport */}
      <div className="flex-1 overflow-auto p-5 font-mono text-xs leading-relaxed bg-slate-50 dark:bg-slate-950 max-h-[500px] lg:max-h-[620px]">
        <div className="flex gap-4">
          {/* Line numbers column */}
          <div className="text-right text-slate-400 dark:text-slate-600 select-none border-r border-slate-200 dark:border-slate-800 pr-3.5 min-w-[2.5rem]">
            {code.split("\n").map((_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>

          {/* Actual highlighted code */}
          <div className="flex-1 overflow-x-auto whitespace-pre">
            {highlightVba(code)}
          </div>
        </div>
      </div>

      {/* How to use guidelines footer */}
      <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/20 border-t border-slate-200 dark:border-slate-800 flex gap-3 text-xs leading-normal">
        <AlertCircle size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
        <div className="text-slate-600 dark:text-slate-300">
          <p className="font-extrabold uppercase tracking-wider text-slate-950 dark:text-white mb-1 text-[10px]">How to install in Microsoft Excel:</p>
          <ol className="list-decimal pl-4 space-y-1">
            <li>Open your destination Excel Workbook.</li>
            <li>Press <kbd className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded font-bold">ALT + F11</kbd> to open the VBA Editor.</li>
            <li>Click <strong className="text-slate-900 dark:text-white">Insert &gt; Module</strong>, or right-click files and import the downloaded <code className="text-indigo-600 dark:text-indigo-400">.bas</code> file.</li>
            <li>Paste the copied code, close VBA, and run the macro via <kbd className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded font-bold">ALT + F8</kbd>.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
