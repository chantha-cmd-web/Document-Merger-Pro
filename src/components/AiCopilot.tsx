import React, { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Loader2, Sparkles, AlertCircle, Copy, Check } from "lucide-react";
import { CombinerConfig, CopilotMessage } from "../types";

interface AiCopilotProps {
  currentCode: string;
  config: CombinerConfig;
}

export default function AiCopilot({ currentCode, config }: AiCopilotProps) {
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: "initial-msg",
      role: "assistant",
      content: "Hello! I am your Excel VBA Architect Copilot. I can help you customize the generated macro, convert it to handle Google Sheets API or Mac formats, implement advanced file-skipping, or debug Excel-specific compilation warnings. What would you like to build or customize today?",
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const starterPrompts = [
    { text: "Only merge sheet if tab color is Red", label: "Color Filter" },
    { text: "Add progress bar popup to the VBA code", label: "Progress Bar" },
    { text: "Make this macro compatible with Excel for Mac", label: "Mac Compatibility" },
    { text: "Filter out empty rows from the final dataset", label: "Clean Empty Rows" },
  ];

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (text: string) => {
    if (!text.trim() || isLoading) return;

    setErrorMsg("");
    const userMsg: CopilotMessage = {
      id: Math.random().toString(36).substr(2, 9),
      role: "user",
      content: text,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/vba-copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: text,
          currentCode,
          config,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to fetch response from Copilot server.");
      }

      const data = await response.json();
      const assistantMsg: CopilotMessage = {
        id: Math.random().toString(36).substr(2, 9),
        role: "assistant",
        content: data.result,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Network issue connecting to VBA Copilot endpoint.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyCode = async (code: string, blockId: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(blockId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error("Failed to copy", err);
    }
  };

  // Helper to extract vba code blocks and render clean markdown
  const renderMessageContent = (msg: CopilotMessage) => {
    const parts = msg.content.split(/(```vba[\s\S]*?```|```[\s\S]*?```)/g);

    return parts.map((part, index) => {
      if (part.startsWith("```vba") || part.startsWith("```")) {
        const lines = part.split("\n");
        // Remove the starting ```vba or ```
        const firstLine = lines[0];
        const isVba = firstLine.includes("vba");
        const codeContent = lines.slice(1, -1).join("\n");
        const blockId = `${msg.id}-block-${index}`;

        return (
          <div key={index} className="my-3 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden shadow-sm bg-slate-50 dark:bg-slate-950 font-mono text-xs">
            <div className="bg-slate-100 dark:bg-slate-900 px-3.5 py-1.5 flex justify-between items-center text-[11px] text-slate-500 dark:text-slate-400 font-sans border-b border-slate-200 dark:border-slate-800">
              <span>{isVba ? "Custom VBA Code Block" : "Reference Snippet"}</span>
              <button
                onClick={() => handleCopyCode(codeContent, blockId)}
                className="flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-100 transition-colors cursor-pointer"
              >
                {copiedId === blockId ? (
                  <>
                    <Check size={12} className="text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    <span>Copy Snippet</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-3.5 overflow-x-auto text-slate-800 dark:text-slate-200 leading-normal max-h-[350px]">
              <code>{codeContent}</code>
            </pre>
          </div>
        );
      }

      // Simple Markdown text parser for bold elements and list bullet points
      const textLines = part.split("\n").map((line, lIdx) => {
        let content: React.ReactNode = line;

        // Bold formatting **text**
        if (line.includes("**")) {
          const boldParts = line.split(/\*\*(.*?)\*\*/g);
          content = boldParts.map((bPart, bpIdx) => {
            if (bpIdx % 2 === 1) {
              return <strong key={bpIdx} className="font-semibold text-slate-950 dark:text-white">{bPart}</strong>;
            }
            return bPart;
          });
        }

        if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
          return (
            <li key={lIdx} className="ml-4 list-disc mb-1 text-slate-700 dark:text-slate-300">
              {line.trim().substring(2)}
            </li>
          );
        }

        if (line.trim() === "") {
          return <div key={lIdx} className="h-2" />;
        }

        return <p key={lIdx} className="mb-2 text-slate-700 dark:text-slate-300 leading-relaxed">{content}</p>;
      });

      return <div key={index}>{textLines}</div>;
    });
  };

  return (
    <div id="ai-copilot" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-6 shadow-sm flex flex-col h-[580px] lg:h-full">
      {/* Copilot Header */}
      <div className="flex items-center gap-2.5 mb-4 shrink-0 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="bg-indigo-100 dark:bg-indigo-950 p-2 rounded text-indigo-600 dark:text-indigo-400">
          <Sparkles size={20} />
        </div>
        <div>
          <h2 className="text-xs font-extrabold uppercase tracking-widest text-slate-900 dark:text-white">AI VBA Copilot</h2>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-bold">Customize, troubleshoot, and adapt macros in real-time</p>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-4 mb-4 text-sm min-h-0">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 max-w-[85%] ${
              msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
            }`}
          >
            <div
              className={`p-2.5 rounded shrink-0 h-9 w-9 flex items-center justify-center border ${
                msg.role === "user"
                  ? "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                  : "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-900/30 text-indigo-600 dark:text-indigo-400"
              }`}
            >
              {msg.role === "user" ? <User size={16} /> : <Bot size={16} />}
            </div>

            <div
              className={`p-3.5 rounded border ${
                msg.role === "user"
                  ? "bg-slate-50 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800 text-slate-900 dark:text-white"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
              }`}
            >
              <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
                {msg.role === "user" ? "You" : "VBA Architect"}
              </div>
              <div>{renderMessageContent(msg)}</div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 mr-auto max-w-[85%]">
            <div className="p-2.5 rounded shrink-0 h-9 w-9 flex items-center justify-center border bg-indigo-50 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-900/30 text-indigo-600 dark:text-indigo-400 animate-pulse">
              <Bot size={16} />
            </div>
            <div className="p-4 rounded border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 flex items-center gap-2 text-slate-500 dark:text-slate-400">
              <Loader2 size={14} className="animate-spin text-indigo-600 shrink-0" />
              <span className="text-xs">Analyzing rules and custom crafting VBA instructions...</span>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="flex gap-2.5 items-center p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 text-rose-700 dark:text-rose-400 text-xs rounded">
            <AlertCircle size={14} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div ref={chatBottomRef} />
      </div>

      {/* Starter prompts */}
      {messages.length === 1 && !isLoading && (
        <div className="grid grid-cols-2 gap-2 mb-4 shrink-0">
          {starterPrompts.map((prompt, pIdx) => (
            <button
              key={pIdx}
              onClick={() => handleSend(prompt.text)}
              className="text-left text-xs p-2 bg-slate-50 dark:bg-slate-950 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 hover:border-indigo-200 dark:hover:border-indigo-900 border border-slate-100 dark:border-slate-800 rounded text-slate-600 dark:text-slate-400 transition-all cursor-pointer"
            >
              <div className="font-extrabold text-indigo-600 dark:text-indigo-400 text-[9px] uppercase tracking-wider mb-0.5">{prompt.label}</div>
              <div className="truncate text-[11px]">{prompt.text}</div>
            </button>
          ))}
        </div>
      )}

      {/* Input area */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(inputValue);
        }}
        className="flex gap-2 shrink-0 pt-3 border-t border-slate-100 dark:border-slate-800"
      >
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={isLoading}
          placeholder="Ask a question or request a macro adjustment..."
          className="flex-1 text-xs px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!inputValue.trim() || isLoading}
          className="bg-indigo-600 hover:bg-indigo-700 text-white p-2.5 rounded shadow-sm transition-colors cursor-pointer disabled:opacity-50"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
