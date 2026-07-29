import React, { useState, useRef } from "react";
import { Upload, FileUp, X, CheckCircle, FileSpreadsheet, Download, Loader2, RefreshCw, Layers } from "lucide-react";
import * as XLSX from "xlsx";
import { CombinerConfig } from "../types";

interface FileItem {
  id: string;
  name: string;
  size: number;
  type: string;
  sheets: string[];
  workbook: XLSX.WorkBook;
}

interface InBrowserCombinerProps {
  config: CombinerConfig;
}

export default function InBrowserCombiner({ config }: InBrowserCombinerProps) {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState("Combined_Output.xlsx");
  const [statusMsg, setStatusMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    if (e.dataTransfer.files) {
      processUploadedFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processUploadedFiles(Array.from(e.target.files));
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const processUploadedFiles = async (uploadedFiles: File[]) => {
    setIsProcessing(true);
    setStatusMsg("Parsing uploaded files...");
    const allowedExtensions = ["xlsx", "xls", "csv", "ods"];
    
    const parsedItems: FileItem[] = [];

    for (const file of uploadedFiles) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "";
      if (!allowedExtensions.includes(ext)) {
        console.warn(`Unsupported file format skipped: ${file.name}`);
        continue;
      }

      try {
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data, {
          type: "array",
          cellStyles: true,
          cellFormula: true,
          cellNF: true,
          cellDates: true,
          sheetStubs: true
        });
        parsedItems.push({
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          size: file.size,
          type: ext,
          sheets: workbook.SheetNames,
          workbook: workbook,
        });
      } catch (err) {
        console.error(`Error reading ${file.name}:`, err);
      }
    }

    setFiles((prev) => [...prev, ...parsedItems]);
    setIsProcessing(false);
    setStatusMsg("");
    setDownloadUrl(null); // Clear previous output
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setDownloadUrl(null);
  };

  const clearAll = () => {
    setFiles([]);
    setDownloadUrl(null);
    setStatusMsg("");
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const combineFilesInBrowser = async () => {
    if (files.length === 0) return;
    setIsProcessing(true);
    setStatusMsg("Merging sheets & compiling workbook structure...");

    try {
      const isWorksheet = config.mergeMode === "WORKSHEET";
      const newWb = XLSX.utils.book_new();

      if (isWorksheet) {
        // Stack mode: cell-by-cell copy preserving formulas, formats, and styles
        const combinedSheet: any = {};
        let currentCombinedRow = 0;
        let isFirstSheet = true;
        let maxCols = 0;

        files.forEach((fileItem) => {
          fileItem.sheets.forEach((sheetName, sIdx) => {
            // Apply filtering rules
            if (config.sheetFilter === "FIRST" && sIdx > 0) return;
            if (config.sheetFilter === "MATCH" && sheetName !== config.sheetMatchName) return;

            const worksheet = fileItem.workbook.Sheets[sheetName];
            if (!worksheet || !worksheet["!ref"]) return;

            const range = XLSX.utils.decode_range(worksheet["!ref"]);
            const numCols = range.e.c - range.s.c + 1;
            
            if (isFirstSheet) {
              maxCols = numCols;
              // Copy column widths from first sheet if they exist
              if (worksheet["!cols"]) {
                combinedSheet["!cols"] = [...worksheet["!cols"]];
              }
            }

            let startRow = range.s.r;
            const headerRowsCount = config.headerRows || 1;

            if (config.hasHeaders) {
              if (isFirstSheet) {
                // Copy header rows
                for (let r = range.s.r; r < range.s.r + headerRowsCount; r++) {
                  for (let c = range.s.c; c <= range.e.c; c++) {
                    const srcCellRef = XLSX.utils.encode_cell({ r: r, c: c });
                    const srcCell = worksheet[srcCellRef];
                    if (srcCell) {
                      const destCellRef = XLSX.utils.encode_cell({ r: currentCombinedRow, c: c });
                      combinedSheet[destCellRef] = { ...srcCell };
                    }
                  }
                  
                  // Add tracking column header if needed
                  if (config.addSourceColumn) {
                    const trackingCellRef = XLSX.utils.encode_cell({ r: currentCombinedRow, c: maxCols });
                    combinedSheet[trackingCellRef] = { t: "s", v: config.sourceColumnHeader || "Source_File" };
                  }
                  
                  currentCombinedRow++;
                }
                startRow = range.s.r + headerRowsCount;
                isFirstSheet = false;
              } else if (config.skipHeaders) {
                // Skip header rows on subsequent files
                startRow = range.s.r + headerRowsCount;
              }
            } else {
              isFirstSheet = false;
            }

            // Copy data rows
            for (let r = startRow; r <= range.e.r; r++) {
              // Check if row is entirely blank
              let isRowBlank = true;
              for (let c = range.s.c; c <= range.e.c; c++) {
                const srcCellRef = XLSX.utils.encode_cell({ r: r, c: c });
                const srcCell = worksheet[srcCellRef];
                if (srcCell && srcCell.v !== undefined && srcCell.v !== null && srcCell.v !== "") {
                  isRowBlank = false;
                  break;
                }
              }

              if (isRowBlank) continue; // Skip entirely blank rows

              // Copy cells
              for (let c = range.s.c; c <= range.e.c; c++) {
                const srcCellRef = XLSX.utils.encode_cell({ r: r, c: c });
                const srcCell = worksheet[srcCellRef];
                if (srcCell) {
                  const destCellRef = XLSX.utils.encode_cell({ r: currentCombinedRow, c: c });
                  combinedSheet[destCellRef] = { ...srcCell };
                }
              }

              // Add tracking column data if needed
              if (config.addSourceColumn) {
                const trackingCellRef = XLSX.utils.encode_cell({ r: currentCombinedRow, c: maxCols });
                combinedSheet[trackingCellRef] = { t: "s", v: fileItem.name };
              }

              currentCombinedRow++;
            }
          });
        });

        if (currentCombinedRow === 0) {
          throw new Error("No data was compiled based on current configuration rules.");
        }

        // Set combined sheet range bounds
        combinedSheet["!ref"] = XLSX.utils.encode_range({
          s: { r: 0, c: 0 },
          e: { r: currentCombinedRow - 1, c: config.addSourceColumn ? maxCols : maxCols - 1 }
        });

        XLSX.utils.book_append_sheet(newWb, combinedSheet, "Combined_Data");

      } else {
        // Separate Tabs Mode
        let sheetIndex = 0;
        const usedSheetNames = new Set<string>();

        files.forEach((fileItem) => {
          fileItem.sheets.forEach((sheetName, sIdx) => {
            if (config.sheetFilter === "FIRST" && sIdx > 0) return;
            if (config.sheetFilter === "MATCH" && sheetName !== config.sheetMatchName) return;

            const worksheet = fileItem.workbook.Sheets[sheetName];
            sheetIndex++;

            // Renaming Rules
            let baseName = sheetName;
            const cleanFileName = fileItem.name.replace(/\.[^/.]+$/, "");

            if (config.renameRule === "FILENAME") {
              baseName = cleanFileName;
            } else if (config.renameRule === "INDEX") {
              baseName = `Sheet_${sheetIndex}`;
            } else if (config.renameRule === "PREFIX_INDEX") {
              baseName = `${config.renamePrefix || "Merge_"}${sheetIndex}`;
            } else if (config.renameRule === "CUSTOM_MAP") {
              baseName = `${cleanFileName}_${sheetName}`;
            }

            // Standard Excel sheet constraints (Replace illegal characters, trim to 31 chars)
            let finalName = baseName
              .replace(/[:\\/?*[\]]/g, "_")
              .substring(0, 31);

            // Handle duplicate sheet names
            let counter = 1;
            let uniqueName = finalName;
            while (usedSheetNames.has(uniqueName.toLowerCase())) {
              const suffix = `_${counter}`;
              uniqueName = (finalName.substring(0, 31 - suffix.length) + suffix);
              counter++;
            }

            usedSheetNames.add(uniqueName.toLowerCase());
            XLSX.utils.book_append_sheet(newWb, worksheet, uniqueName);
          });
        });
      }

      // Output Workbook preserving cell formats and styles
      const wbout = XLSX.write(newWb, { bookType: "xlsx", type: "binary", cellStyles: true });
      const s2ab = (s: string) => {
        const buf = new ArrayBuffer(s.length);
        const view = new Uint8Array(buf);
        for (let i = 0; i < s.length; i++) view[i] = s.charCodeAt(i) & 0xff;
        return buf;
      };

      const blob = new Blob([s2ab(wbout)], { type: "application/octet-stream" });
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
      setStatusMsg("Combine complete! Your consolidated file is ready.");
    } catch (err: any) {
      console.error(err);
      setStatusMsg(`Merge failed: ${err.message || "An unexpected error occurred"}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div id="in-browser-combiner" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-6 shadow-sm flex flex-col h-full">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="bg-indigo-100 dark:bg-indigo-950 p-2 rounded text-indigo-600 dark:text-indigo-400">
          <Layers size={20} />
        </div>
        <div>
          <h2 className="text-xs font-extrabold uppercase tracking-widest text-slate-900 dark:text-white">Run Online in Browser</h2>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider font-bold">Merge files locally without configuring Excel macro scripts</p>
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={triggerFileSelect}
        className={`border-2 border-dashed rounded p-8 text-center cursor-pointer transition-all duration-200 ${
          isDragging
            ? "border-indigo-500 bg-indigo-50/55 dark:bg-indigo-950/20"
            : "border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 bg-slate-50/50 dark:bg-slate-950/20"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".xlsx,.xls,.csv,.ods"
          onChange={handleFileSelect}
          className="hidden"
        />
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 rounded text-slate-400 dark:text-slate-500 shadow-sm">
            <Upload size={24} className="text-slate-500 dark:text-slate-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Drag & drop files or <span className="text-indigo-600 hover:underline">browse</span>
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
              Supports .xlsx, .xls, .csv, and .ods spreadsheet files
            </p>
          </div>
        </div>
      </div>

      {/* Action panel & File List */}
      {files.length > 0 && (
        <div className="mt-5 flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Files to Combine ({files.length})
            </h4>
            <button
              onClick={clearAll}
              className="text-[10px] font-bold uppercase tracking-wider text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 flex items-center gap-1 cursor-pointer"
            >
              <X size={12} />
              Clear list
            </button>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[180px] border border-slate-200 dark:border-slate-800 rounded divide-y divide-slate-100 dark:divide-slate-800 bg-slate-50/50 dark:bg-slate-950/20 pr-1">
            {files.map((file) => (
              <div key={file.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <FileSpreadsheet className="text-indigo-600 dark:text-indigo-500 shrink-0" size={16} />
                  <div className="overflow-hidden">
                    <p className="font-semibold text-slate-900 dark:text-white truncate" title={file.name}>
                      {file.name}
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">
                      {formatSize(file.size)} • {file.sheets.length} Sheets: ({file.sheets.join(", ")})
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => removeFile(file.id)}
                  className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  title="Remove from queue"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>

          {/* Combined Download action panel */}
          <div className="mt-5 border-t border-slate-200 dark:border-slate-800 pt-4 flex flex-col gap-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1">
                  Output Filename
                </label>
                <input
                  type="text"
                  value={outputFileName}
                  onChange={(e) => setOutputFileName(e.target.value)}
                  className="w-full text-xs px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="e.g. Consolidated_Data.xlsx"
                />
              </div>

              <div className="flex items-end">
                {downloadUrl ? (
                  <a
                    href={downloadUrl}
                    download={outputFileName}
                    className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] uppercase tracking-wider font-bold py-2.5 px-4 rounded shadow-sm transition-colors"
                  >
                    <Download size={14} />
                    Download Merged File
                  </a>
                ) : (
                  <button
                    onClick={combineFilesInBrowser}
                    disabled={isProcessing}
                    className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-[10px] uppercase tracking-wider font-bold py-2.5 px-4 rounded shadow-sm transition-colors cursor-pointer disabled:opacity-75"
                  >
                    {isProcessing ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <RefreshCw size={14} />
                    )}
                    Combine Files Now
                  </button>
                )}
              </div>
            </div>

            {statusMsg && (
              <div className="flex items-center gap-2 text-xs font-medium text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/20 px-3.5 py-2.5 rounded border border-indigo-100 dark:border-indigo-950/45">
                {isProcessing ? (
                  <Loader2 size={14} className="animate-spin text-indigo-600 shrink-0" />
                ) : (
                  <CheckCircle size={14} className="text-indigo-600 shrink-0" />
                )}
                <span>{statusMsg}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
