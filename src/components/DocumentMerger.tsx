import React, { useState, useRef, useEffect } from "react";
import { 
  UploadCloud, 
  X, 
  ArrowUp, 
  ArrowDown, 
  Trash2, 
  Settings, 
  Sun, 
  Moon, 
  CheckCircle2, 
  AlertCircle, 
  Layers, 
  Download, 
  Sparkles,
  FileText,
  FileSpreadsheet,
  File,
  Image as ImageIcon,
  ExternalLink,
  ChevronRight,
  Globe,
  Plus
} from "lucide-react";
import { DocumentFile, MergeOptions, MergeProgress } from "../types";

export default function DocumentMerger() {
  const [files, setFiles] = useState<DocumentFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [isUrlImporting, setIsUrlImporting] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  
  // Merge Options State
  const [options, setOptions] = useState<MergeOptions>({
    inputFormat: "ALL",
    mergeMode: "SINGLE_DOC",
    outputFormat: "PDF",
    outputFileName: "consolidated_document",
  });

  // Progress and Results State
  const [progress, setProgress] = useState<MergeProgress>({
    status: "idle",
    percent: 0,
    message: "",
  });
  const [downloadId, setDownloadId] = useState<string | null>(null);
  const [mergedFileName, setMergedFileName] = useState("");
  const [mergedSize, setMergedSize] = useState<number>(0);
  const [errorLog, setErrorLog] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Apply dark class to document body/root
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  // Handle drag and drop events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      uploadFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      uploadFiles(Array.from(e.target.files));
    }
  };

  // Upload files to the real backend Express server
  const uploadFiles = async (selectedFiles: File[]) => {
    // Basic file limits validation
    if (files.length + selectedFiles.length > 100) {
      setProgress({
        status: "error",
        percent: 0,
        message: "Maximum limit of 100 files reached. Please clear some files first.",
      });
      return;
    }

    setProgress({
      status: "uploading",
      percent: 20,
      message: "Uploading files to workspace...",
    });

    const formData = new FormData();
    selectedFiles.forEach((file) => {
      formData.append("files", file);
    });

    try {
      const response = await fetch("/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to upload files to backend workspace.");
      }

      const result = await response.json();
      
      if (result.success && result.files) {
        const uploaded: DocumentFile[] = result.files.map((file: any) => ({
          id: file.id,
          name: file.name,
          size: file.size,
          mimetype: file.mimetype,
          path: file.path,
          uploadedAt: file.uploadedAt
        }));

        setFiles((prev) => [...prev, ...uploaded]);
        setProgress({
          status: "idle",
          percent: 0,
          message: `${selectedFiles.length} file(s) uploaded successfully!`,
        });
      }
    } catch (err: any) {
      setProgress({
        status: "error",
        percent: 0,
        message: err.message || "An error occurred during file upload.",
      });
    }
  };

  // Delete uploaded file from workspace
  const handleDeleteFile = async (id: string) => {
    try {
      const response = await fetch(`/file/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setFiles((prev) => prev.filter((f) => f.id !== id));
      } else {
        const data = await response.json();
        throw new Error(data.error || "Failed to delete file from workspace.");
      }
    } catch (err: any) {
      console.error(err);
      // Fallback local UI removal if backend is out of sync
      setFiles((prev) => prev.filter((f) => f.id !== id));
    }
  };

  // Clear all files from workspace
  const handleClearFiles = async () => {
    setProgress({
      status: "idle",
      percent: 0,
      message: "Workspace cleared."
    });
    setDownloadId(null);
    setErrorLog(null);

    // Delete each file from backend
    for (const f of files) {
      try {
        await fetch(`/file/${f.id}`, { method: "DELETE" });
      } catch (err) {
        console.error("Cleanup deletion failed for ID:", f.id);
      }
    }
    setFiles([]);
  };

  // Reorder files (Up/Down)
  const moveFile = (index: number, direction: "up" | "down") => {
    if (direction === "up" && index === 0) return;
    if (direction === "down" && index === files.length - 1) return;

    const targetIdx = direction === "up" ? index - 1 : index + 1;
    const reordered = [...files];
    const temp = reordered[index];
    reordered[index] = reordered[targetIdx];
    reordered[targetIdx] = temp;
    setFiles(reordered);
  };

  // Paste / Download File from URL
  const handleUrlImport = async () => {
    if (!urlInput.trim()) return;
    setIsUrlImporting(true);
    setProgress({
      status: "uploading",
      percent: 40,
      message: "Fetching file from URL..."
    });

    try {
      const parsedUrl = new URL(urlInput);
      const fileName = parsedUrl.pathname.split("/").pop() || "downloaded_file";
      
      // Fetch file and convert to blob, then upload
      const fetchRes = await fetch(urlInput);
      if (!fetchRes.ok) throw new Error("Failed to download file from the provided URL.");
      const blob = await fetchRes.blob();
      const fileObj = new File([blob], fileName, { type: blob.type || "application/octet-stream" });
      
      await uploadFiles([fileObj]);
      setUrlInput("");
    } catch (err: any) {
      setProgress({
        status: "error",
        percent: 0,
        message: `URL Import failed: ${err.message || "Invalid or unreachable URL."}`,
      });
    } finally {
      setIsUrlImporting(false);
    }
  };

  // Submit Merge request to backend
  const handleMerge = async () => {
    if (files.length === 0) {
      setProgress({
        status: "error",
        percent: 0,
        message: "Please upload at least one file to merge.",
      });
      return;
    }

    setDownloadId(null);
    setErrorLog(null);
    setProgress({
      status: "merging",
      percent: 30,
      message: "Validating file signatures and formatting rules...",
    });

    const fileIds = files.map((f) => f.id);

    try {
      // Simulate real progress steps
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev.percent < 90) {
            return {
              ...prev,
              percent: prev.percent + 15,
              message: getProgressMessage(prev.percent + 15)
            };
          }
          return prev;
        });
      }, 700);

      const response = await fetch("/merge", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fileIds,
          inputFormat: options.inputFormat,
          mergeMode: options.mergeMode,
          outputFormat: options.outputFormat,
          outputFileName: options.outputFileName,
        }),
      });

      clearInterval(interval);

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Backend engine failed to merge files.");
      }

      const result = await response.json();

      if (result.success && result.downloadId) {
        setDownloadId(result.downloadId);
        setMergedFileName(result.fileName);
        setMergedSize(result.size);
        setProgress({
          status: "success",
          percent: 100,
          message: "Files consolidated and compiled successfully!",
        });
      }
    } catch (err: any) {
      setErrorLog(err.message || "An unexpected consolidation error occurred.");
      setProgress({
        status: "error",
        percent: 0,
        message: err.message || "Consolidation failed. See detail log below.",
      });
    }
  };

  const getProgressMessage = (pct: number) => {
    if (pct < 50) return "Compiling document sections and structure...";
    if (pct < 80) return "Running optimization algorithms and metadata binding...";
    return "Finalizing output structure and writing file stream...";
  };

  // Helper: File Type Icon Router
  const getFileIcon = (fileName: string) => {
    const ext = fileName.split(".").pop()?.toLowerCase();
    const colors = {
      pdf: "text-rose-500 bg-rose-50 dark:bg-rose-950/20",
      excel: "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/20",
      word: "text-blue-500 bg-blue-50 dark:bg-blue-950/20",
      image: "text-amber-500 bg-amber-50 dark:bg-amber-950/20",
      general: "text-slate-500 bg-slate-50 dark:bg-slate-900/20"
    };

    if (ext === "pdf") {
      return { icon: <FileText className="w-5 h-5" />, style: colors.pdf };
    }
    if (["xlsx", "xls", "xlsm", "xlsb", "csv", "tsv", "ods"].includes(ext || "")) {
      return { icon: <FileSpreadsheet className="w-5 h-5" />, style: colors.excel };
    }
    if (["docx", "doc", "html"].includes(ext || "")) {
      return { icon: <FileText className="w-5 h-5" />, style: colors.word };
    }
    if (["jpg", "jpeg", "png"].includes(ext || "")) {
      return { icon: <ImageIcon className="w-5 h-5" />, style: colors.image };
    }
    return { icon: <File className="w-5 h-5" />, style: colors.general };
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  // When input format changes, automatically pre-select ideal output formats
  const handleInputFormatChange = (fmt: any) => {
    let idealOutput = "PDF";
    let idealMode = "SINGLE_DOC";
    
    if (fmt === "Excel") {
      idealOutput = "XLSX";
      idealMode = "SINGLE_WORKBOOK";
    } else if (fmt === "PowerPoint") {
      idealOutput = "PPTX";
      idealMode = "SINGLE_PRES";
    } else if (fmt === "Image") {
      idealOutput = "PDF";
      idealMode = "SINGLE_DOC";
    }

    setOptions((prev) => ({
      ...prev,
      inputFormat: fmt,
      outputFormat: idealOutput as any,
      mergeMode: idealMode as any
    }));
  };

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col gap-6 font-sans">
      
      {/* breadcrumbs */}
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        <span>Home</span>
        <ChevronRight size={12} />
        <span className="text-blue-500 dark:text-blue-400">Document Merger</span>
        <div className="ml-auto flex items-center gap-2">
          {/* Theme switcher button */}
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="p-1.5 rounded-full bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
          >
            {theme === "light" ? <Moon size={14} /> : <Sun size={14} />}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side: Merge & Conversion options */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Glassmorphic Options Card */}
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/60 dark:border-slate-800/60 shadow-xl rounded-2xl p-6 transition-all duration-300">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                <Settings className="w-5 h-5 animate-spin-slow" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">
                  Merge Configurations
                </h3>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  Select rules for compiling your stream.
                </p>
              </div>
            </div>

            {/* Input Format filter */}
            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Input Format Filter
              </label>
              <div className="grid grid-cols-3 gap-2">
                {["ALL", "PDF", "Word", "Excel", "PowerPoint", "Image"].map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => handleInputFormatChange(fmt)}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-all cursor-pointer text-center ${
                      options.inputFormat === fmt
                        ? "bg-blue-500 border-blue-500 text-white shadow-md shadow-blue-500/10"
                        : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            {/* Merge Mode */}
            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Merge Mode Selection
              </label>
              <div className="flex flex-col gap-2">
                {[
                  { id: "SINGLE_DOC", label: "Merge into one document", desc: "PDFs, Word documents, HTML compiled" },
                  { id: "SINGLE_WORKBOOK", label: "Merge into one workbook", desc: "Append Excel sheets as tabs" },
                  { id: "SINGLE_PRES", label: "Merge into one presentation", desc: "Slides and pages compiled" },
                  { id: "ZIP_ARCHIVE", label: "Merge into ZIP package", desc: "Archive original files into a secure ZIP" },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => setOptions((prev) => ({ ...prev, mergeMode: mode.id as any }))}
                    className={`p-3 text-left rounded-xl border transition-all cursor-pointer ${
                      options.mergeMode === mode.id
                        ? "bg-blue-500/5 dark:bg-blue-500/10 border-blue-500 text-blue-600 dark:text-blue-400"
                        : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <div className="text-xs font-bold">{mode.label}</div>
                    <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">{mode.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Output Format */}
            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Target Output Format
              </label>
              <select
                value={options.outputFormat}
                onChange={(e) => setOptions((prev) => ({ ...prev, outputFormat: e.target.value as any }))}
                className="w-full bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden focus:border-blue-500 cursor-pointer"
              >
                {["PDF", "DOCX", "XLSX", "PPTX", "HTML", "PNG", "JPG", "ZIP"].map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt} Output Document
                  </option>
                ))}
              </select>
            </div>

            {/* Target file name */}
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Output File Name
              </label>
              <input
                type="text"
                placeholder="consolidated_document"
                value={options.outputFileName}
                onChange={(e) => setOptions((prev) => ({ ...prev, outputFileName: e.target.value }))}
                className="w-full bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden focus:border-blue-500"
              />
            </div>

          </div>

          {/* Quick FAQ / Security Limits Card */}
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/60 dark:border-slate-800/60 shadow-xl rounded-2xl p-5">
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">
              Security &amp; Capacity
            </h4>
            <div className="flex flex-col gap-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span>Maximum File Size Limit</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">100 MB</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span>Maximum Allowed Files</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">100 files</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span>File Storage Sandbox</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">Auto-clean (30m)</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Rate Limit</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">60 req/min</span>
              </div>
            </div>
          </div>

        </div>

        {/* Right Side: Main Upload, Sorting list, progress bar and trigger actions */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          
          {/* Drag and Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 ${
              isDragging
                ? "border-blue-500 bg-blue-50/20 dark:bg-blue-950/20 shadow-md shadow-blue-500/5"
                : "border-slate-300 dark:border-slate-800 bg-white/40 dark:bg-slate-900/40 hover:bg-slate-50/50 dark:hover:bg-slate-900/60"
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              multiple
              className="hidden"
            />
            
            <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 mb-4 shadow-sm">
              <UploadCloud className="w-6 h-6 animate-pulse" />
            </div>

            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1">
              Drag &amp; drop files here, or <span className="text-blue-500 hover:underline">browse</span>
            </h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 max-w-md">
              Supports PDF, Word, Excel, PowerPoint, ODS, HTML, CSV, Images up to 100MB per file.
            </p>
          </div>

          {/* Paste URL Optional Box */}
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/60 dark:border-slate-800/60 rounded-2xl p-4 flex gap-2 items-center">
            <div className="text-slate-400 dark:text-slate-500">
              <Globe className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Paste a direct document URL to import (e.g. https://example.com/doc.pdf)..."
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="flex-1 text-xs bg-transparent border-0 focus:ring-0 focus:outline-hidden text-slate-700 dark:text-slate-300"
              disabled={isUrlImporting}
            />
            <button
              onClick={handleUrlImport}
              disabled={isUrlImporting || !urlInput.trim()}
              className="py-1.5 px-3 bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-40 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1 shrink-0"
            >
              {isUrlImporting ? "Importing..." : "Add URL"}
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Files List & Preview with Drag to Reorder */}
          {files.length > 0 && (
            <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/60 dark:border-slate-800/60 shadow-xl rounded-2xl p-6">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <span>Workspace Files</span>
                  <span className="bg-blue-500/10 text-blue-500 text-[10px] px-2 py-0.5 rounded-full font-bold">
                    {files.length}
                  </span>
                </h4>
                <button
                  onClick={handleClearFiles}
                  className="text-xs font-bold text-rose-500 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              </div>

              {/* Files List container */}
              <div className="flex flex-col gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                {files.map((file, idx) => {
                  const itemIcon = getFileIcon(file.name);
                  return (
                    <div
                      key={file.id}
                      className="group flex items-center justify-between p-3 rounded-xl bg-slate-50/60 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800/40 hover:border-slate-200 dark:hover:border-slate-700 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Custom visual file icon */}
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${itemIcon.style}`}>
                          {itemIcon.icon}
                        </div>
                        
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate pr-4" title={file.name}>
                            {file.name}
                          </p>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                            {formatSize(file.size)} • {file.mimetype || "Document"}
                          </p>
                        </div>
                      </div>

                      {/* Controls (Move Up/Down, Delete) */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => moveFile(idx, "up")}
                          disabled={idx === 0}
                          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-20 text-slate-400 dark:text-slate-500 cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => moveFile(idx, "down")}
                          disabled={idx === files.length - 1}
                          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-20 text-slate-400 dark:text-slate-500 cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteFile(file.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 text-slate-400 hover:text-rose-500 cursor-pointer"
                          title="Delete file"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Trigger button controls */}
          <div className="flex gap-4">
            <button
              onClick={handleMerge}
              disabled={files.length === 0 || ["uploading", "merging"].includes(progress.status)}
              className="flex-1 py-3.5 bg-blue-500 hover:bg-blue-600 active:scale-98 disabled:opacity-50 text-white font-bold text-sm rounded-2xl shadow-xl shadow-blue-500/15 cursor-pointer transition-all flex items-center justify-center gap-2"
            >
              <Layers className="w-4 h-4" />
              <span>{progress.status === "merging" ? "Consolidating Files..." : "Merge Documents"}</span>
            </button>
            <button
              onClick={handleClearFiles}
              disabled={files.length === 0}
              className="py-3.5 px-6 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300 font-bold text-sm rounded-2xl transition-all cursor-pointer"
            >
              Clear Files
            </button>
          </div>

          {/* Progress and feedback display */}
          {progress.status !== "idle" && (
            <div className={`p-5 rounded-2xl border backdrop-blur-md transition-all duration-300 ${
              progress.status === "success"
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                : progress.status === "error"
                ? "bg-rose-500/10 border-rose-500/20 text-rose-800 dark:text-rose-300"
                : "bg-blue-500/10 border-blue-500/20 text-blue-800 dark:text-blue-300"
            }`}>
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 shrink-0">
                  {progress.status === "success" ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : progress.status === "error" ? (
                    <AlertCircle className="w-5 h-5 text-rose-500" />
                  ) : (
                    <Sparkles className="w-5 h-5 text-blue-500 animate-spin-slow" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <h5 className="text-xs font-bold uppercase tracking-wider">
                    {progress.status === "success" && "Consolidation Success"}
                    {progress.status === "error" && "Engine Consolidation Failed"}
                    {progress.status === "uploading" && "Uploading Workspace Files"}
                    {progress.status === "merging" && "Document Consolidation In-Progress"}
                  </h5>
                  <p className="text-xs mt-1 opacity-90">{progress.message}</p>

                  {/* Progress Bar */}
                  {["uploading", "merging"].includes(progress.status) && (
                    <div className="w-full bg-slate-200 dark:bg-slate-800/60 h-1.5 rounded-full mt-3.5 overflow-hidden">
                      <div
                        className="bg-blue-500 h-full rounded-full transition-all duration-300"
                        style={{ width: `${progress.percent}%` }}
                      ></div>
                    </div>
                  )}

                  {/* Downloader box upon success */}
                  {progress.status === "success" && downloadId && (
                    <div className="mt-4 p-3 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-emerald-500/10 flex items-center justify-between gap-3 animate-in fade-in duration-300">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                          {mergedFileName}
                        </p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                          Consolidated Output File • {formatSize(mergedSize)}
                        </p>
                      </div>
                      <a
                        href={`/download/${downloadId}`}
                        className="py-1.5 px-3.5 bg-emerald-500 hover:bg-emerald-600 text-white hover:scale-102 transition-all font-bold text-xs rounded-lg cursor-pointer shrink-0 flex items-center gap-1.5 shadow-md shadow-emerald-500/10"
                      >
                        <span>Download</span>
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Error Details Log Area */}
          {errorLog && (
            <div className="bg-rose-500/5 border border-rose-500/20 p-4 rounded-xl">
              <span className="text-[10px] font-bold uppercase text-rose-500 tracking-wider block mb-2">
                Consolidation Error Logs
              </span>
              <pre className="text-[10px] text-rose-400 dark:text-rose-300 font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-[120px]">
                {errorLog}
              </pre>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
