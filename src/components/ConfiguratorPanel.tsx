import { CombinerConfig, PresetScenario } from "../types";
import { FolderGit2, HardDrive, Info, Layers, Zap, ShieldAlert, CheckCircle } from "lucide-react";
import { PRESET_SCENARIOS } from "../vbaGenerator";

interface ConfiguratorPanelProps {
  config: CombinerConfig;
  onChange: (updated: CombinerConfig) => void;
}

export default function ConfiguratorPanel({ config, onChange }: ConfiguratorPanelProps) {
  
  const updateField = (field: keyof CombinerConfig, value: any) => {
    onChange({
      ...config,
      [field]: value,
    });
  };

  const applyPreset = (preset: PresetScenario) => {
    onChange({
      ...config,
      ...preset.config,
    });
  };

  return (
    <div id="configurator-panel" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-6 shadow-sm flex flex-col gap-6">
      
      {/* Preset Scenarios Header Quick Toggles */}
      <div>
        <h3 className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2.5">
          Quick Preset Templates
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {PRESET_SCENARIOS.map((preset) => {
            // Check if current config matches the preset's primary keys
            const isActive = 
              config.mergeMode === preset.config.mergeMode && 
              config.recursive === preset.config.recursive &&
              config.fileFilter === preset.config.fileFilter;

            return (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset)}
                className={`p-3 text-left border rounded transition-all cursor-pointer flex flex-col gap-1.5 ${
                  isActive
                    ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20"
                    : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className={`text-xs font-bold ${isActive ? "text-indigo-700 dark:text-indigo-300" : "text-slate-900 dark:text-white"}`}>
                    {preset.title}
                  </span>
                  {isActive && <CheckCircle size={12} className="text-indigo-600 dark:text-indigo-400 shrink-0" />}
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal line-clamp-2">
                  {preset.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <hr className="border-slate-100 dark:border-slate-800" />

      {/* 1. Core Output Mode */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-slate-900 dark:text-white">
          <Layers size={16} className="text-indigo-600 dark:text-indigo-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider">1. Output Compilation Mode</h4>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          <label className={`border p-4 rounded flex flex-col gap-2 cursor-pointer transition-all ${
            config.mergeMode === "WORKBOOK"
              ? "border-indigo-500 bg-indigo-50/25 dark:bg-indigo-950/10"
              : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40"
          }`}>
            <input
              type="radio"
              name="mergeMode"
              checked={config.mergeMode === "WORKBOOK"}
              onChange={() => updateField("mergeMode", "WORKBOOK")}
              className="sr-only"
            />
            <span className="text-xs font-bold text-slate-900 dark:text-white">Separate Tabs</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Compile each file (or sheet) into its own separate tab in the master workbook.
            </span>
          </label>

          <label className={`border p-4 rounded flex flex-col gap-2 cursor-pointer transition-all ${
            config.mergeMode === "WORKSHEET"
              ? "border-indigo-500 bg-indigo-50/25 dark:bg-indigo-950/10"
              : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40"
          }`}>
            <input
              type="radio"
              name="mergeMode"
              checked={config.mergeMode === "WORKSHEET"}
              onChange={() => updateField("mergeMode", "WORKSHEET")}
              className="sr-only"
            />
            <span className="text-xs font-bold text-slate-900 dark:text-white">Stacked Single Sheet</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Stack rows from all sheets vertically into one continuous combined worksheet.
            </span>
          </label>
        </div>
      </div>

      {/* 2. Directory & Filtering Rules */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-slate-900 dark:text-white border-t border-slate-100 dark:border-slate-800 pt-4">
          <FolderGit2 size={16} className="text-indigo-600 dark:text-indigo-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider">2. Directory &amp; File Filtering</h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Subdirectories Toggle */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Search Deep Folders</span>
            <label className="relative flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.recursive}
                onChange={(e) => updateField("recursive", e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Process folders &amp; all subdirectories recursively
              </span>
            </label>
          </div>

          {/* File pattern matching */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center justify-between">
              <span>File Filter Wildcard</span>
              <span className="text-[10px] text-slate-400 tracking-normal normal-case">e.g. *.xlsx or *Sales*</span>
            </label>
            <input
              type="text"
              value={config.fileFilter}
              onChange={(e) => updateField("fileFilter", e.target.value)}
              className="text-xs px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              placeholder="*.xlsx"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Sheets within file selection */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Sheets to Extract</label>
            <select
              value={config.sheetFilter}
              onChange={(e) => updateField("sheetFilter", e.target.value)}
              className="text-xs px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="ALL">Extract all sheets in each workbook</option>
              <option value="FIRST">Extract first sheet only</option>
              <option value="MATCH">Only extract sheet matching custom name</option>
            </select>
          </div>

          {config.sheetFilter === "MATCH" && (
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Match Sheet Name</label>
              <input
                type="text"
                value={config.sheetMatchName}
                onChange={(e) => updateField("sheetMatchName", e.target.value)}
                className="text-xs px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                placeholder="Sheet1"
              />
            </div>
          )}
        </div>
      </div>

      {/* 3. Output Customizations (renaming vs headers) */}
      <div className="flex flex-col gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
        <div className="flex items-center gap-2 text-slate-900 dark:text-white">
          <HardDrive size={16} className="text-indigo-600 dark:text-indigo-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider">3. Compilation Rules &amp; Renaming</h4>
        </div>

        {config.mergeMode === "WORKBOOK" ? (
          // Renaming Rules (Workbooks tabs mode)
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Renaming Rule (Tab Name)</label>
              <select
                value={config.renameRule}
                onChange={(e) => updateField("renameRule", e.target.value)}
                className="text-xs px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="KEEP">Keep original sheet name</option>
                <option value="FILENAME">Rename to original file name</option>
                <option value="INDEX">Rename sequentially (e.g. Sheet_1, Sheet_2)</option>
                <option value="PREFIX_INDEX">Prefix with index (e.g. Data_1, Data_2)</option>
                <option value="CUSTOM_MAP">Combine (File_Name + Sheet_Name)</option>
              </select>
            </div>

            {config.renameRule === "PREFIX_INDEX" && (
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Prefix Text</label>
                <input
                  type="text"
                  value={config.renamePrefix}
                  onChange={(e) => updateField("renamePrefix", e.target.value)}
                  className="text-xs px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="Merge_"
                />
              </div>
            )}
          </div>
        ) : (
          // Stacking/single worksheet controls
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Table Headers</span>
                <label className="relative flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.hasHeaders}
                    onChange={(e) => updateField("hasHeaders", e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Source spreadsheets contain header rows
                  </span>
                </label>
              </div>

              {config.hasHeaders && (
                <>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Number of Header Rows</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      value={config.headerRows}
                      onChange={(e) => updateField("headerRows", parseInt(e.target.value) || 1)}
                      className="text-xs px-3 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Skip Duplicate Headers</span>
                    <label className="relative flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.skipHeaders}
                        onChange={(e) => updateField("skipHeaders", e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        Only include headers from the first file
                      </span>
                    </label>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Tracking Column</span>
                <label className="relative flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.addSourceColumn}
                    onChange={(e) => updateField("addSourceColumn", e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Add a tracking column indicating original filename
                  </span>
                </label>
              </div>

              {config.addSourceColumn && (
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Header Column Name</label>
                  <input
                    type="text"
                    value={config.sourceColumnHeader}
                    onChange={(e) => updateField("sourceColumnHeader", e.target.value)}
                    className="text-xs px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    placeholder="Source_File"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4. Speed & Execution Optimization */}
      <div className="flex flex-col gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
        <div className="flex items-center gap-2 text-slate-900 dark:text-white">
          <Zap size={16} className="text-indigo-600 dark:text-indigo-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider">4. Fast Execution Optimizations (VBA Only)</h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-2.5">
            <label className="relative flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.optScreenUpdating}
                onChange={(e) => updateField("optScreenUpdating", e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Turn off Screen Updating
              </span>
            </label>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 ml-11 leading-normal">
              Stops Excel from redrawing visually on every workbook load. Makes execution up to 10x faster.
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            <label className="relative flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.optManualCalc}
                onChange={(e) => updateField("optManualCalc", e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Enable Manual Calculation Mode
              </span>
            </label>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 ml-11 leading-normal">
              Postpones sheet calculations until the merge is completely finished. Prevents cell lag on huge files.
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-1">
          <div className="flex flex-col gap-2.5">
            <label className="relative flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.optDisplayAlerts}
                onChange={(e) => updateField("optDisplayAlerts", e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Silence Excel Alerts
              </span>
            </label>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 ml-11 leading-normal">
              Suppresses dialog popups like "Save changes?", "Update external links?", or clipboard warnings.
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            <label className="relative flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.optEnableEvents}
                onChange={(e) => updateField("optEnableEvents", e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Disable Trigger Events
              </span>
            </label>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 ml-11 leading-normal">
              Blocks Worksheet_Change and Workbook_Open VBA event handlers from launching repeatedly on every file opened.
            </span>
          </div>
        </div>
      </div>

      {/* 5. Error Handling & Logs */}
      <div className="flex flex-col gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
        <div className="flex items-center gap-2 text-slate-900 dark:text-white">
          <ShieldAlert size={16} className="text-indigo-600 dark:text-indigo-400" />
          <h4 className="text-xs font-bold uppercase tracking-wider">5. Error Handling &amp; Stability (VBA Only)</h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Corrupted File Rule</label>
            <select
              value={config.errorHandling}
              onChange={(e) => updateField("errorHandling", e.target.value)}
              className="text-xs px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="SKIP_LOG">Skip damaged files and print failure logs to VBA console</option>
              <option value="SKIP_SILENT">Skip silently and resume processing</option>
              <option value="HALT">Halt execution and show macro crash details popup</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">Status Bar Monitor</span>
            <label className="relative flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.optStatusBar}
                onChange={(e) => updateField("optStatusBar", e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Display live file progress on Excel Status Bar
              </span>
            </label>
          </div>
        </div>
      </div>

    </div>
  );
}
