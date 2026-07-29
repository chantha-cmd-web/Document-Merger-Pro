import { useState, useEffect } from "react";
import { 
  FileCode, 
  Layers, 
  Sparkles, 
  FileText,
  LayoutGrid
} from "lucide-react";
import { CombinerConfig } from "./types";
import { generateVBACode } from "./vbaGenerator";
import ConfiguratorPanel from "./components/ConfiguratorPanel";
import VbaCodeDisplay from "./components/VbaCodeDisplay";
import InBrowserCombiner from "./components/InBrowserCombiner";
import DocumentMerger from "./components/DocumentMerger";
import AiCopilot from "./components/AiCopilot";

const INITIAL_CONFIG: CombinerConfig = {
  mergeMode: "WORKBOOK",
  recursive: false,
  fileFilter: "*.xlsx",
  sheetFilter: "ALL",
  sheetMatchName: "Sheet1",
  renameRule: "FILENAME",
  renamePrefix: "Merge_",
  hasHeaders: true,
  headerRows: 1,
  skipHeaders: true,
  addSourceColumn: true,
  sourceColumnHeader: "Source_File",
  optScreenUpdating: true,
  optManualCalc: true,
  optDisplayAlerts: true,
  optEnableEvents: true,
  optStatusBar: true,
  errorHandling: "SKIP_LOG",
};

export default function App() {
  const [config, setConfig] = useState<CombinerConfig>(INITIAL_CONFIG);
  const [vbaCode, setVbaCode] = useState("");
  const [activeTab, setActiveTab] = useState<"merger" | "vba" | "browser">("merger");
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);

  // Re-generate VBA whenever config changes
  useEffect(() => {
    const code = generateVBACode(config);
    setVbaCode(code);
  }, [config]);

  return (
    <div className="min-h-screen bg-linear-to-b from-slate-50 to-slate-100 text-slate-800 dark:from-slate-950 dark:to-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      
      {/* Top Professional Header Bar */}
      <nav className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-40 px-8 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-extrabold text-sm tracking-tight shrink-0">
            DM
          </div>
          <div>
            <h1 className="text-sm font-black tracking-widest uppercase text-slate-900 dark:text-white flex items-center gap-1.5">
              DOCUMENT MERGER PRO
            </h1>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
              UNIVERSAL DOCUMENT COMPILER &amp; CONVERTER
            </p>
          </div>
        </div>

        {/* Main Tabs in Header */}
        <div className="flex gap-4 items-center">
          <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex items-center">
            <button
              onClick={() => setActiveTab("merger")}
              className={`flex items-center justify-center gap-2 px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "merger"
                  ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <FileText size={12} />
              <span>Document Merger</span>
            </button>

            <button
              onClick={() => setActiveTab("vba")}
              className={`flex items-center justify-center gap-2 px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "vba"
                  ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <FileCode size={12} />
              <span>VBA Macro Workspace</span>
            </button>

            <button
              onClick={() => setActiveTab("browser")}
              className={`flex items-center justify-center gap-2 px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "browser"
                  ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <Layers size={12} />
              <span>In-Browser Sheets</span>
            </button>
          </div>

          {/* AI Copilot Side Toggle */}
          <button
            onClick={() => setIsCopilotOpen(!isCopilotOpen)}
            className={`flex items-center justify-center gap-2 px-4 py-2 text-[10px] font-bold uppercase tracking-wider rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
              isCopilotOpen
                ? "bg-blue-600 border-blue-600 text-white"
                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <Sparkles size={12} />
            <span>AI Copilot</span>
          </button>
        </div>
      </nav>

      {/* Main Workspace */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-8 py-8 flex gap-6 relative min-h-0">
        
        {/* Left/Middle core workspace */}
        <div className="flex-1 flex flex-col gap-6 min-w-0">
          
          {activeTab === "merger" ? (
            // Tab 1: Universal Document Merger (Primary)
            <DocumentMerger />
          ) : activeTab === "vba" ? (
            // Tab 2: VBA Macro Generator Panel
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Controls Column */}
              <div className="lg:col-span-5 flex flex-col gap-6">
                
                {/* Intro Card */}
                <div className="bg-slate-900 border border-slate-800 text-white p-6 rounded-2xl relative overflow-hidden">
                  <div className="absolute right-0 bottom-0 opacity-5">
                    <LayoutGrid size={150} />
                  </div>
                  <div className="relative z-10 flex flex-col gap-3">
                    <span className="bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[9px] font-bold tracking-widest uppercase px-2.5 py-1 rounded-full self-start">
                      Developer Utility
                    </span>
                    <h2 className="text-base font-extrabold tracking-tight">Instant VBA Configuration</h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Toggle settings below to instantly update your macro code. Our code generator is fully safe, prevents Excel limits (like 31-character tab names), and is highly optimized.
                    </p>
                  </div>
                </div>

                {/* Configuration controls */}
                <ConfiguratorPanel config={config} onChange={setConfig} />
              </div>

              {/* Code Display Column */}
              <div className="lg:col-span-7 h-full">
                <VbaCodeDisplay code={vbaCode} />
              </div>

            </div>
          ) : (
            // Tab 3: In-Browser Instant Sheets Merger workspace
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Controls Sidebar */}
              <div className="lg:col-span-5 flex flex-col gap-6">
                
                <div className="bg-slate-900 border border-slate-800 text-white p-6 rounded-2xl relative overflow-hidden">
                  <div className="absolute right-0 bottom-0 opacity-5">
                    <Layers size={150} />
                  </div>
                  <div className="relative z-10 flex flex-col gap-3">
                    <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-bold tracking-widest uppercase px-2.5 py-1 rounded-full self-start">
                      Offline Engine
                    </span>
                    <h2 className="text-base font-extrabold tracking-tight">Browser Excel Processor</h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Need a quick merge without writing macros? Upload files here. Changing settings in the control panel below updates how our in-browser SheetJS engine stacks and renames your tabs in real-time.
                    </p>
                  </div>
                </div>

                {/* Shared config toggles so user can refine the browser compile directly */}
                <ConfiguratorPanel config={config} onChange={setConfig} />
              </div>

              {/* Drag-n-drop Area */}
              <div className="lg:col-span-7 h-full">
                <InBrowserCombiner config={config} />
              </div>

            </div>
          )}

        </div>

        {/* Floating / Right docked AI Copilot Side Panel */}
        {isCopilotOpen && (
          <div className="w-[360px] lg:w-[410px] shrink-0 h-full max-h-[820px] sticky top-24 z-30 animate-in slide-in-from-right duration-250">
            <AiCopilot currentCode={vbaCode} config={config} />
          </div>
        )}

      </main>

      {/* Pro Footer */}
      <footer className="h-10 bg-slate-950 border-t border-slate-800/80 flex items-center px-8 justify-between shrink-0">
        <div className="flex items-center gap-4">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="text-[10px] text-slate-400 font-mono tracking-tighter uppercase">Document.Compiler.Ready — Ingress Node Connected</span>
        </div>
        <div className="text-[10px] text-slate-500 font-mono hidden md:block">
          Cluster Memory allocation: 512MB Sandbox | Rate Limit Guard: Enabled
        </div>
      </footer>

    </div>
  );
}
