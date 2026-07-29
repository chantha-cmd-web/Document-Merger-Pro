import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";

// Import document merging engine
import {
  mergePdfs,
  mergeExcels,
  mergeImages,
  createZip,
  convertWithLibreOffice,
} from "./src/backendMerger.js";

dotenv.config();

const app = express();
const PORT = 3000;

// Setup directories
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
const CONSOLIDATED_DIR = path.join(process.cwd(), "consolidated");

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(CONSOLIDATED_DIR)) {
  fs.mkdirSync(CONSOLIDATED_DIR, { recursive: true });
}

app.use(express.json());

// In-memory session stores
interface UploadedFileMetadata {
  id: string;
  name: string;
  size: number;
  mimetype: string;
  path: string;
  uploadedAt: string;
}

interface MergedFileMetadata {
  id: string;
  name: string;
  path: string;
  createdAt: string;
}

const uploadedFilesMap = new Map<string, UploadedFileMetadata>();
const mergedFilesMap = new Map<string, MergedFileMetadata>();

// Rate Limiting Middleware
const rateLimitsMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 60; // 60 requests per minute

function rateLimiter(req: express.Request, res: express.Response, next: express.NextFunction) {
  const ip = req.ip || "unknown-ip";
  const now = Date.now();
  const limit = rateLimitsMap.get(ip);

  if (!limit || now > limit.resetTime) {
    rateLimitsMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return next();
  }

  limit.count++;
  if (limit.count > MAX_REQUESTS_PER_WINDOW) {
     res.status(429).json({ error: "Too many requests. Please try again in a minute." });
     return;
  }
  next();
}

app.use(rateLimiter);

// Multer configurations
const ALLOWED_EXTS = [
  ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".xlsm", ".xlsb", ".ppt", ".pptx",
  ".ods", ".csv", ".tsv", ".html", ".jpg", ".jpeg", ".png"
];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${uuidv4()}${ext}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100 MB Limit
    files: 100,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTS.includes(ext)) {
      return cb(new Error(`Forbidden file extension. Supported formats: ${ALLOWED_EXTS.join(", ")}`));
    }
    cb(null, true);
  }
});

/**
 * REST API Endpoints
 */

// 1. POST /upload (handles uploading single/multiple files)
app.post("/upload", upload.array("files", 100), (req, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
       res.status(400).json({ error: "No files uploaded." });
       return;
    }

    const metadataList: UploadedFileMetadata[] = files.map((f) => {
      const fileId = uuidv4();
      const meta: UploadedFileMetadata = {
        id: fileId,
        name: f.originalname,
        size: f.size,
        mimetype: f.mimetype,
        path: f.path,
        uploadedAt: new Date().toISOString(),
      };
      uploadedFilesMap.set(fileId, meta);
      return meta;
    });

    res.status(200).json({ success: true, files: metadataList });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "File upload failed." });
  }
});

// Alias supporting both /api/upload and /upload
app.post("/api/upload", upload.array("files", 100), (req, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
       res.status(400).json({ error: "No files uploaded." });
       return;
    }

    const metadataList: UploadedFileMetadata[] = files.map((f) => {
      const fileId = uuidv4();
      const meta: UploadedFileMetadata = {
        id: fileId,
        name: f.originalname,
        size: f.size,
        mimetype: f.mimetype,
        path: f.path,
        uploadedAt: new Date().toISOString(),
      };
      uploadedFilesMap.set(fileId, meta);
      return meta;
    });

    res.status(200).json({ success: true, files: metadataList });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "File upload failed." });
  }
});

// 2. DELETE /file/:id (deletes an uploaded file)
const deleteFileHandler = (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const fileMeta = uploadedFilesMap.get(id);

    if (!fileMeta) {
       res.status(404).json({ error: "File not found." });
       return;
    }

    if (fs.existsSync(fileMeta.path)) {
      fs.unlinkSync(fileMeta.path);
    }
    uploadedFilesMap.delete(id);

    res.status(200).json({ success: true, message: "File removed from temporary workspace." });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to delete file." });
  }
};
app.delete("/file/:id", deleteFileHandler);
app.delete("/api/file/:id", deleteFileHandler);

// 3. POST /merge (handles combining files)
const mergeHandler = async (req: express.Request, res: express.Response) => {
  try {
    const { fileIds, inputFormat, mergeMode, outputFormat, outputFileName } = req.body;

    if (!fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
       res.status(400).json({ error: "Missing file IDs for merging." });
       return;
    }

    // Resolve physical file paths
    const filesToMerge: UploadedFileMetadata[] = [];
    for (const id of fileIds) {
      const meta = uploadedFilesMap.get(id);
      if (meta && fs.existsSync(meta.path)) {
        filesToMerge.push(meta);
      }
    }

    if (filesToMerge.length === 0) {
       res.status(400).json({ error: "None of the specified files could be located on server." });
       return;
    }

    const outputExt = `.${outputFormat.toLowerCase()}`;
    const cleanOutputName = outputFileName 
      ? (outputFileName.endsWith(outputExt) ? outputFileName : `${outputFileName}${outputExt}`)
      : `consolidated_${uuidv4().substring(0, 8)}${outputExt}`;
    
    const outputFilePath = path.join(CONSOLIDATED_DIR, `${uuidv4()}${outputExt}`);

    // Core Merging Matrix Router
    if (mergeMode === "ZIP_ARCHIVE" || outputFormat === "ZIP") {
      const paths = filesToMerge.map((f) => f.path);
      const names = filesToMerge.map((f) => f.name);
      await createZip(paths, names, outputFilePath);
    } else if (outputFormat === "PDF") {
      // PDF or Image to PDF, or converted items
      const resolvedPathsForPdf: string[] = [];
      
      for (const file of filesToMerge) {
        const ext = path.extname(file.name).toLowerCase();
        if (ext === ".pdf" || ext === ".jpg" || ext === ".jpeg" || ext === ".png") {
          resolvedPathsForPdf.push(file.path);
        } else {
          // Convert Word/Excel/PowerPoint using LibreOffice
          const convertedPath = await convertWithLibreOffice(file.path, CONSOLIDATED_DIR, "pdf");
          resolvedPathsForPdf.push(convertedPath);
        }
      }

      await mergePdfs(resolvedPathsForPdf, outputFilePath);
    } else if (outputFormat === "XLSX" || mergeMode === "SINGLE_WORKBOOK") {
      // Excel/CSV/TSV Sheets Consolidation
      const excelPaths: string[] = [];
      for (const file of filesToMerge) {
        const ext = path.extname(file.name).toLowerCase();
        if ([".xlsx", ".xls", ".csv", ".tsv", ".ods"].includes(ext)) {
          excelPaths.push(file.path);
        } else {
          const convertedPath = await convertWithLibreOffice(file.path, CONSOLIDATED_DIR, "xlsx");
          excelPaths.push(convertedPath);
        }
      }

      const mMode = mergeMode === "SINGLE_WORKBOOK" ? "WORKBOOK" : "WORKSHEET";
      await mergeExcels(excelPaths, outputFilePath, mMode);
    } else if (["PNG", "JPG"].includes(outputFormat)) {
      // Combine/process images
      const imagePaths = filesToMerge.map((f) => f.path);
      await mergeImages(imagePaths, outputFilePath);
    } else {
      // Fallback format conversion (HTML/DOCX/PPTX)
      const primaryFile = filesToMerge[0];
      const targetFmt = outputFormat.toLowerCase() as any;
      const convertedPath = await convertWithLibreOffice(primaryFile.path, CONSOLIDATED_DIR, targetFmt);
      fs.copyFileSync(convertedPath, outputFilePath);
    }

    const downloadId = uuidv4();
    mergedFilesMap.set(downloadId, {
      id: downloadId,
      name: cleanOutputName,
      path: outputFilePath,
      createdAt: new Date().toISOString(),
    });

    res.status(200).json({
      success: true,
      downloadId,
      fileName: cleanOutputName,
      size: fs.statSync(outputFilePath).size
    });
  } catch (err: any) {
    console.error("Merge error:", err);
    res.status(500).json({ error: err.message || "Document consolidation failed." });
  }
};
app.post("/merge", mergeHandler);
app.post("/api/merge", mergeHandler);

// 4. GET /download/:id (downloads the consolidated output file)
const downloadHandler = (req: express.Request, res: express.Response) => {
  try {
    const { id } = req.params;
    const mergedMeta = mergedFilesMap.get(id);

    if (!mergedMeta || !fs.existsSync(mergedMeta.path)) {
       res.status(404).json({ error: "Consolidated file expired or not found." });
       return;
    }

    res.download(mergedMeta.path, mergedMeta.name, (err) => {
      if (!err) {
        // Automatic cleanup post-download
        try {
          fs.unlinkSync(mergedMeta.path);
          mergedFilesMap.delete(id);
        } catch (cleanupErr) {
          console.error("Cleanup error after download:", cleanupErr);
        }
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Failed to download file." });
  }
};
app.get("/download/:id", downloadHandler);
app.get("/api/download/:id", downloadHandler);


// Initialize Gemini SDK with telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Copilot AI API endpoint for helper integration
app.post("/api/vba-copilot", async (req, res) => {
  try {
    const { prompt, currentCode, config } = req.body;

    if (!prompt) {
       res.status(400).json({ error: "Prompt is required." });
       return;
    }

    const systemInstruction = `You are an elite Document Merger Architect and VBA Specialist.
Your goal is to help the user customize, optimize, and debug scripts or workflows for merging multiple documents, PDFs, Excel sheets, and images.

RULES:
1. Speak in a professional, helpful, objective tone.
2. Highlight what was changed. Return your response in clean markdown.
3. Avoid generic filler words like "supercharge" or "empower".`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.2,
      },
    });

    res.json({ result: response.text });
  } catch (error: any) {
    console.error("Error calling Gemini API:", error);
    res.status(500).json({ error: error.message || "An error occurred with the AI service." });
  }
});

// Periodic local storage cleanup task (removes items older than 30 minutes)
setInterval(() => {
  const thirtyMinsAgo = Date.now() - 30 * 60 * 1000;

  // Clean uploaded files
  uploadedFilesMap.forEach((meta, id) => {
    const time = new Date(meta.uploadedAt).getTime();
    if (time < thirtyMinsAgo) {
      try {
        if (fs.existsSync(meta.path)) {
          fs.unlinkSync(meta.path);
        }
        uploadedFilesMap.delete(id);
        console.log(`Cleaned expired upload file: ${meta.name}`);
      } catch (err) {
        console.error(`Failed to clean expired file ${meta.name}:`, err);
      }
    }
  });

  // Clean merged files
  mergedFilesMap.forEach((meta, id) => {
    const time = new Date(meta.createdAt).getTime();
    if (time < thirtyMinsAgo) {
      try {
        if (fs.existsSync(meta.path)) {
          fs.unlinkSync(meta.path);
        }
        mergedFilesMap.delete(id);
        console.log(`Cleaned expired consolidated file: ${meta.name}`);
      } catch (err) {
        console.error(`Failed to clean expired file ${meta.name}:`, err);
      }
    }
  });
}, 5 * 60 * 1000); // Check every 5 minutes

// Vite Middleware Integration
async function initializeServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode with Vite Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Universal Document Merger server running on http://localhost:${PORT}`);
  });
}

initializeServer().catch((err) => {
  console.error("Failed to start server:", err);
});
