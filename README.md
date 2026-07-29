# Document Merger Pro & VBA Workspace

A production-ready, full-stack, responsive **Universal Document Merger** web application. It features a premium, glassmorphic UI, real-time file upload parsing, responsive layout ordering, and high-performance server-side file consolidation.

## 🚀 Key Features

### 📁 Document Merger Dashboard (Primary Tab)
* **Multiple File Upload**: Drag-and-drop or file browsing for up to 100 files, with file sizes of up to 100MB supported.
* **Format Agnostic**: Consolidates and merges **PDF, DOC, DOCX, XLS, XLSX, XLSM, XLSB, PPT, PPTX, ODS, CSV, TSV, HTML, and Images (JPG, PNG)**.
* **Drag-and-Drop Sorting & Controls**: Reorder files before compilation using interactive upward/downward buttons or mouse drag handles.
* **Flexible Merge Rules**:
  * **Merge into one document** (combining PDFs, Word pages, converted sheets, and images).
  * **Merge into one workbook** (stacking spreadsheet records or compiling individual tabs).
  * **Merge into one presentation** (compiling visual slide pages).
  * **Merge into ZIP package** (securely compressing all elements).
* **Target Dropdowns**: Seamless outputs into PDF, DOCX, XLSX, PPTX, HTML, PNG, JPG, or ZIP.
* **Paste Direct URLs**: Input any online public document URL to import and append directly to your merge stream.

### 🛡️ Enterprise Security & Validation
* **Strict Whitelist Filtering**: Checks mime-types and extensions against secure file standards.
* **Rate Limiting**: Custom token-bucket style rate limiting (60 requests/minute per client IP).
* **Automatic Workspace Cleanup**: Cron-based background workers periodically wipe uploaded files older than 30 minutes to safeguard sensitive data.

---

## 🛠️ Technology Stack & Architecture

### Frontend
* **React 19 & Vite**: Ultra-fast build and reactive state rendering.
* **Tailwind CSS**: Custom modern styles, layouts, responsive margins, and instant theme switches.
* **Lucide Icons**: Unified visual aesthetics across the workspace.

### Backend
* **Node.js & Express**: High-concurrency event-driven API server.
* **Multer**: Multi-part form stream parser supporting direct files and buffer handling.
* **pdf-lib**: Highly performant server-side PDF manipulation, copy, and rendering.
* **xlsx (SheetJS)**: In-memory worksheet parsing, style cloning, and custom tab binding.
* **sharp**: Vertically/horizontally stitches, composites, and scales visual images.
* **adm-zip**: Lightning-fast, in-memory archive builder.

---

## 🗂️ Project Structure

```bash
├── server.ts               # Express.js core API router and asset server
├── metadata.json           # Application descriptor and permission configuration
├── package.json            # Node.js project manifests and script triggers
├── src/
│   ├── App.tsx             # Main application controller and tab navigator
│   ├── main.tsx            # Main DOM entrypoint
│   ├── index.css           # Global Tailwind declarations
│   ├── types.ts            # Common TypeScript models and options declarations
│   ├── backendMerger.ts    # Server-side high-speed merger and conversion engine
│   └── components/
│       ├── DocumentMerger.tsx    # Universal merger dashboard & progress trackers
│       ├── InBrowserCombiner.tsx # Lightweight SheetJS browser compiler
│       ├── ConfiguratorPanel.tsx  # Advanced VBA parameter panel
│       ├── VbaCodeDisplay.tsx    # Highlighting viewer for generated macro code
│       └── AiCopilot.tsx         # Collapsible Gemini-driven optimization assistant
```

---

## 💻 Installation & Local Development

### Prerequisites
* **Node.js** v18+ 
* **npm** or **bun** / **yarn**

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Up Environment Variables
Create a `.env` file in the root directory (refer to `.env.example`):
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Start Development Server
```bash
npm run dev
```
The server will boot and run on: **`http://localhost:3000`**

### 4. Build and Run Production
```bash
npm run build
npm start
```

---

## 🐳 Docker Deployment

The application includes full Docker containment.

### 1. Build the Docker Image
```bash
docker build -t document-merger-pro .
```

### 2. Run the Container
```bash
docker run -p 3000:3000 --env GEMINI_API_KEY=your_key_here document-merger-pro
```

---

## ☁️ Production Cloud Deployment

### Frontend Deployment (Vercel / Netlify)
Since this is a full-stack Node.js server with active filesystem merging, **it is recommended to deploy as a combined container or server**. However, if you wish to host the static frontend on Vercel:
1. Configure Vite Output: Ensure the build directory is `dist/`.
2. Environment: Set `VITE_API_URL` to point to your deployed backend.

### Backend Deployment (Render / Railway / Cloud Run)
1. **Render / Railway**: Select **Node.js / Web Service** as the runtime.
2. Build Command: `npm run build`
3. Start Command: `npm start`
4. Port: Bind to port `3000` (or allow Render/Railway to set the `PORT` environment variable).
5. Environment Variables: Define `GEMINI_API_KEY` in the service dashboard settings.
