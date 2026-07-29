export type MergeMode = "WORKBOOK" | "WORKSHEET";

export type SheetFilterMode = "ALL" | "FIRST" | "MATCH";

export type RenameRuleMode = "KEEP" | "FILENAME" | "INDEX" | "PREFIX_INDEX" | "CUSTOM_MAP";

export type ErrorHandlingMode = "SKIP_LOG" | "SKIP_SILENT" | "HALT";

export interface CombinerConfig {
  mergeMode: MergeMode;
  recursive: boolean;
  fileFilter: string;
  sheetFilter: SheetFilterMode;
  sheetMatchName: string;
  
  // Sheet Renaming options
  renameRule: RenameRuleMode;
  renamePrefix: string;
  
  // Worksheet Stacking (one worksheet) options
  hasHeaders: boolean;
  headerRows: number;
  skipHeaders: boolean;
  addSourceColumn: boolean;
  sourceColumnHeader: string;
  
  // Speed Optimizations
  optScreenUpdating: boolean;
  optManualCalc: boolean;
  optDisplayAlerts: boolean;
  optEnableEvents: boolean;
  optStatusBar: boolean;
  
  // Stability & Flow
  errorHandling: ErrorHandlingMode;
}

export interface CopilotMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export interface PresetScenario {
  id: string;
  title: string;
  description: string;
  config: Partial<CombinerConfig>;
}

// === NEW DOCUMENT MERGER TYPES ===

export type DocInputFormat = "PDF" | "Word" | "Excel" | "PowerPoint" | "Image" | "ALL";

export type DocMergeMode = "SINGLE_DOC" | "SINGLE_WORKBOOK" | "SINGLE_PRES" | "ZIP_ARCHIVE";

export type DocOutputFormat = "PDF" | "DOCX" | "XLSX" | "PPTX" | "HTML" | "PNG" | "JPG" | "ZIP";

export interface DocumentFile {
  id: string;
  name: string;
  size: number;
  mimetype: string;
  path: string; // Server path or local URL
  uploadedAt: string;
}

export interface MergeOptions {
  inputFormat: DocInputFormat;
  mergeMode: DocMergeMode;
  outputFormat: DocOutputFormat;
  outputFileName: string;
}

export interface MergeProgress {
  status: "idle" | "uploading" | "merging" | "success" | "error";
  percent: number;
  message: string;
}
