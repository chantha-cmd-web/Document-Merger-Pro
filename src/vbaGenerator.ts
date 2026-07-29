import { CombinerConfig, PresetScenario } from "./types";

/**
 * Generates custom, optimized VBA code based on the user's configuration.
 */
export function generateVBACode(config: CombinerConfig): string {
  const isWorksheet = config.mergeMode === "WORKSHEET";
  const speedOpt = config.optScreenUpdating || config.optManualCalc || config.optDisplayAlerts || config.optEnableEvents;

  let code = `'====================================================================================\n`;
  code += `' EXCEL MERGE MASTER: AUTOMATED WORKBOOK COMBINER MACRO\n`;
  code += `' Generated on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}\n`;
  code += `' Mode: ${isWorksheet ? "Stack vertically into one Worksheet" : "Combine into separate Worksheets in one Workbook"}\n`;
  code += `' Subdirectories: ${config.recursive ? "Recursive Search (Enabled)" : "Top-level Folder Only"}\n`;
  code += `'====================================================================================\n\n`;

  code += `Sub CombineExcelFiles()\n`;
  code += `    Dim fso As Object\n`;
  code += `    Dim parentFolder As Object\n`;
  code += `    Dim selectedFolderPath As String\n`;
  code += `    Dim destWorkbook As Workbook\n`;
  code += `    Dim destSheet As Worksheet\n`;
  code += `    Dim filesProcessed As Long\n`;
  code += `    Dim sheetsCombined As Long\n`;
  code += `    Dim startTime As Double\n`;
  code += `    Dim filePattern As String\n`;
  code += `    \n`;
  
  if (speedOpt) {
    code += `    ' Speed Optimization variables\n`;
    code += `    Dim originalScreenUpdating As Boolean\n`;
    code += `    Dim originalCalculation As Long\n`;
    code += `    Dim originalDisplayAlerts As Boolean\n`;
    code += `    Dim originalEnableEvents As Boolean\n`;
    code += `    \n`;
  }

  code += `    ' Initialize Timer\n`;
  code += `    startTime = Timer\n`;
  code += `    filesProcessed = 0\n`;
  code += `    sheetsCombined = 0\n`;
  code += `    filePattern = "${config.fileFilter || "*.xlsx"}"\n\n`;

  code += `    ' Select Source Folder\n`;
  code += `    With Application.FileDialog(4) ' msoFileDialogFolderPicker\n`;
  code += `        .Title = "Select Folder Containing Excel Files"\n`;
  code += `        .AllowMultiSelect = False\n`;
  code += `        If .Show = -1 Then\n`;
  code += `            selectedFolderPath = .SelectedItems(1)\n`;
  code += `        Else\n`;
  code += `            MsgBox "No folder selected. Operation cancelled.", vbExclamation, "Cancelled"\n`;
  code += `            Exit Sub\n`;
  code += `        End If\n`;
  code += `    End With\n\n`;

  code += `    ' Setup Destination\n`;
  code += `    Set destWorkbook = ActiveWorkbook\n`;
  if (isWorksheet) {
    code += `    ' Create or clear target Worksheet\n`;
    code += `    On Error Resume Next\n`;
    code += `    Set destSheet = destWorkbook.Sheets("Combined_Data")\n`;
    code += `    On Error GoTo 0\n`;
    code += `    If destSheet Is Nothing Then\n`;
    code += `        Set destSheet = destWorkbook.Sheets.Add(After:=destWorkbook.Sheets(destWorkbook.Sheets.Count))\n`;
    code += `        destSheet.Name = "Combined_Data"\n`;
    code += `    Else\n`;
    code += `        If MsgBox("Sheet 'Combined_Data' already exists. Clear existing data and proceed?", vbYesNo + vbQuestion, "Overwrite Data") = vbYes Then\n`;
    code += `            destSheet.Cells.Clear\n`;
    code += `        Else\n`;
    code += `            Exit Sub\n`;
    code += `        End If\n`;
    code += `    End If\n`;
  }
  code += `    \n`;

  if (speedOpt) {
    code += `    ' Apply Speed Optimizations (Lightning Fast Mode)\n`;
    if (config.optScreenUpdating) {
      code += `    originalScreenUpdating = Application.ScreenUpdating\n`;
      code += `    Application.ScreenUpdating = False\n`;
    }
    if (config.optManualCalc) {
      code += `    originalCalculation = Application.Calculation\n`;
      code += `    Application.Calculation = -4135 ' xlCalculationManual\n`;
    }
    if (config.optDisplayAlerts) {
      code += `    originalDisplayAlerts = Application.DisplayAlerts\n`;
      code += `    Application.DisplayAlerts = False\n`;
    }
    if (config.optEnableEvents) {
      code += `    originalEnableEvents = Application.EnableEvents\n`;
      code += `    Application.EnableEvents = False\n`;
    }
    code += `    \n`;
  }

  code += `    ' Initialize File System Object\n`;
  code += `    Set fso = CreateObject("Scripting.FileSystemObject")\n`;
  code += `    Set parentFolder = fso.GetFolder(selectedFolderPath)\n`;
  code += `    \n`;

  code += `    ' Error handler start\n`;
  code += `    On Error GoTo ErrorCleanup\n\n`;

  if (config.recursive) {
    code += `    ' Recursively scan subfolders and process files\n`;
    if (isWorksheet) {
      code += `    Call ProcessFolderRecursive(parentFolder, filePattern, destSheet, filesProcessed, sheetsCombined, fso)\n`;
    } else {
      code += `    Call ProcessFolderRecursive(parentFolder, filePattern, destWorkbook, filesProcessed, sheetsCombined, fso)\n`;
    }
  } else {
    code += `    ' Process files in top-level folder only\n`;
    if (isWorksheet) {
      code += `    Call ProcessFilesInFolder(parentFolder, filePattern, destSheet, filesProcessed, sheetsCombined)\n`;
    } else {
      code += `    Call ProcessFilesInFolder(parentFolder, filePattern, destWorkbook, filesProcessed, sheetsCombined)\n`;
    }
  }

  code += `\n`;
  code += `Cleanup:\n`;
  if (speedOpt) {
    code += `    ' Restore Excel Environment Settings\n`;
    if (config.optScreenUpdating) code += `    Application.ScreenUpdating = originalScreenUpdating\n`;
    if (config.optManualCalc) code += `    Application.Calculation = originalCalculation\n`;
    if (config.optDisplayAlerts) code += `    Application.DisplayAlerts = originalDisplayAlerts\n`;
    if (config.optEnableEvents) code += `    Application.EnableEvents = originalEnableEvents\n`;
    if (config.optStatusBar) code += `    Application.StatusBar = False\n`;
    code += `    \n`;
  }
  
  code += `    ' Summary Message\n`;
  code += `    MsgBox "Merge completed successfully!" & vbCrLf & vbCrLf & _\n`;
  code += `           "Files Processed: " & filesProcessed & vbCrLf & _\n`;
  code += `           "Sheets Combined: " & sheetsCombined & vbCrLf & _\n`;
  code += `           "Time Elapsed: " & Format((Timer - startTime), "0.0") & " seconds", _\n`;
  code += `           vbInformation, "Merge Summary"\n`;
  code += `    Exit Sub\n\n`;

  code += `ErrorCleanup:\n`;
  if (config.errorHandling === "HALT") {
    code += `    MsgBox "A critical error occurred: " & Err.Description, vbCritical, "Critical Error"\n`;
    code += `    Resume Cleanup\n`;
  } else {
    code += `    ' Log or ignore errors and resume cleanup\n`;
    code += `    Debug.Print "Merge interrupted at: " & Err.Description\n`;
    code += `    Resume Cleanup\n`;
  }
  code += `End Sub\n\n`;

  // --- Helper Sub: ProcessFilesInFolder ---
  code += `'====================================================================================\n`;
  code += `' HELPER: PROCESS FILES IN A SINGLE FOLDER\n`;
  code += `'====================================================================================\n`;
  if (isWorksheet) {
    code += `Sub ProcessFilesInFolder(folderObj As Object, filePattern As String, destSheet As Worksheet, ByRef filesProcessed As Long, ByRef sheetsCombined As Long)\n`;
  } else {
    code += `Sub ProcessFilesInFolder(folderObj As Object, filePattern As String, destWorkbook As Workbook, ByRef filesProcessed As Long, ByRef sheetsCombined As Long)\n`;
  }
  code += `    Dim fileObj As Object\n`;
  code += `    Dim srcWorkbook As Workbook\n`;
  code += `    Dim srcSheet As Worksheet\n`;
  code += `    Dim isMatch As Boolean\n`;
  code += `    Dim ext As String\n`;
  code += `    \n`;
  if (isWorksheet) {
    code += `    Dim nextRow As Long\n`;
    code += `    Dim lastRow As Long\n`;
    code += `    Dim lastCol As Long\n`;
    code += `    Dim copyRange As Range\n`;
    code += `    Dim startHeaderRow As Long\n`;
    code += `    Dim headerRowsCount As Long\n`;
    code += `    \n`;
    code += `    headerRowsCount = ${config.headerRows}\n`;
  } else {
    code += `    Dim baseSheetName As String\n`;
    code += `    Dim targetSheetName As String\n`;
    code += `    Dim sheetIndex As Long\n`;
    code += `    sheetIndex = destWorkbook.Sheets.Count\n`;
  }
  code += `    \n`;
  code += `    For Each fileObj In folderObj.Files\n`;
  code += `        ' Filter file names by extension / pattern\n`;
  code += `        isMatch = False\n`;
  code += `        ext = LCase(Mid(fileObj.Name, InStrRev(fileObj.Name, ".") + 1))\n`;
  
  if (config.fileFilter.includes("csv")) {
    code += `        If ext = "csv" Then isMatch = True\n`;
  } else {
    code += `        If ext Like "xls*" Then isMatch = True\n`;
  }
  
  code += `        ' Handle wildcards if applicable\n`;
  if (config.fileFilter && config.fileFilter !== "*.*" && config.fileFilter !== "*.xls*" && config.fileFilter !== "*.xlsx") {
    code += `        If Not fileObj.Name Like "${config.fileFilter}" Then isMatch = False\n`;
  }
  code += `        \n`;
  code += `        ' Skip active combined workbook to avoid infinite self-merge loops\n`;
  if (isWorksheet) {
    code += `        If fileObj.Name = destSheet.Parent.Name Then isMatch = False\n`;
  } else {
    code += `        If fileObj.Name = destWorkbook.Name Then isMatch = False\n`;
  }
  code += `        \n`;
  code += `        If isMatch Then\n`;
  if (config.optStatusBar) {
    code += `            Application.StatusBar = "Processing: " & fileObj.Name & " (Processed: " & filesProcessed & ")"\n`;
  }
  code += `            On Error Resume Next\n`;
  code += `            ' Open Source File (Read Only for high speed + network safety)\n`;
  code += `            Set srcWorkbook = Workbooks.Open(Filename:=fileObj.Path, ReadOnly:=True, UpdateLinks:=0)\n`;
  code += `            \n`;
  code += `            If Err.Number = 0 Then\n`;
  code += `                filesProcessed = filesProcessed + 1\n`;
  code += `                \n`;
  
  // Sheet extraction loops
  if (config.sheetFilter === "FIRST") {
    code += `                ' ONLY first sheet\n`;
    code += `                Set srcSheet = srcWorkbook.Sheets(1)\n`;
    code += `                Call IntegrateSheet(srcSheet, fileObj.Name, fileObj.Path, ` + (isWorksheet ? "destSheet, nextRow, lastRow, lastCol, copyRange, headerRowsCount, sheetsCombined" : "destWorkbook, sheetIndex") + `)\n`;
  } else if (config.sheetFilter === "MATCH") {
    code += `                ' Match sheet by specific name\n`;
    code += `                On Error Resume Next\n`;
    code += `                Set srcSheet = srcWorkbook.Sheets("${config.sheetMatchName}")\n`;
    code += `                On Error GoTo 0\n`;
    code += `                If Not srcSheet Is Nothing Then\n`;
    code += `                    Call IntegrateSheet(srcSheet, fileObj.Name, fileObj.Path, ` + (isWorksheet ? "destSheet, nextRow, lastRow, lastCol, copyRange, headerRowsCount, sheetsCombined" : "destWorkbook, sheetIndex") + `)\n`;
    code += `                End If\n`;
  } else {
    code += `                ' Loop through all sheets\n`;
    code += `                For Each srcSheet In srcWorkbook.Sheets\n`;
    code += `                    ' Copy only visible/data sheets\n`;
    code += `                    If srcSheet.Visible = -1 And srcSheet.Type = -4167 Then ' xlWorksheet\n`;
    code += `                        Call IntegrateSheet(srcSheet, fileObj.Name, fileObj.Path, ` + (isWorksheet ? "destSheet, nextRow, lastRow, lastCol, copyRange, headerRowsCount, sheetsCombined" : "destWorkbook, sheetIndex") + `)\n`;
    code += `                    End If\n`;
    code += `                Next srcSheet\n`;
  }
  
  code += `                srcWorkbook.Close SaveChanges:=False\n`;
  code += `            Else\n`;
  if (config.errorHandling === "SKIP_LOG") {
    code += `                ' Log failure in a dedicated place\n`;
    code += `                Debug.Print "FAILED TO OPEN: " & fileObj.Name & " - " & Err.Description\n`;
  }
  code += `                Err.Clear\n`;
  code += `            End If\n`;
  code += `            On Error GoTo 0\n`;
  code += `        End If\n`;
  code += `    Next fileObj\n`;
  code += `End Sub\n\n`;

  // --- Helper Sub: ProcessFolderRecursive ---
  if (config.recursive) {
    code += `'====================================================================================\n`;
    code += `' HELPER: RECURSIVE SUBDIRECTORY SCANNERS\n`;
    code += `'====================================================================================\n`;
    if (isWorksheet) {
      code += `Sub ProcessFolderRecursive(folderObj As Object, filePattern As String, destSheet As Worksheet, ByRef filesProcessed As Long, ByRef sheetsCombined As Long, fso As Object)\n`;
    } else {
      code += `Sub ProcessFolderRecursive(folderObj As Object, filePattern As String, destWorkbook As Workbook, ByRef filesProcessed As Long, ByRef sheetsCombined As Long, fso As Object)\n`;
    }
    code += `    Dim subFolder As Object\n`;
    code += `    \n`;
    code += `    ' 1. Process files in current folder\n`;
    code += `    Call ProcessFilesInFolder(folderObj, filePattern, ` + (isWorksheet ? "destSheet" : "destWorkbook") + `, filesProcessed, sheetsCombined)\n`;
    code += `    \n`;
    code += `    ' 2. Walk through each subfolder\n`;
    code += `    For Each subFolder In folderObj.SubFolders\n`;
    code += `        Call ProcessFolderRecursive(subFolder, filePattern, ` + (isWorksheet ? "destSheet" : "destWorkbook") + `, filesProcessed, sheetsCombined, fso)\n`;
    code += `    Next subFolder\n`;
    code += `End Sub\n\n`;
  }

  // --- Helper Sub: IntegrateSheet ---
  code += `'====================================================================================\n`;
  code += `' HELPER: COPIES OR STACKS SOURCE SHEET DATA INTO TARGET SITE\n`;
  code += `'====================================================================================\n`;
  if (isWorksheet) {
    code += `Sub IntegrateSheet(srcSheet As Worksheet, fileName As String, filePath As String, destSheet As Worksheet, ByRef nextRow As Long, ByRef lastRow As Long, ByRef lastCol As Long, ByRef copyRange As Range, ByRef headerRowsCount As Long, ByRef sheetsCombined As Long)\n`;
    code += `    ' Find bounds of source data\n`;
    code += `    lastRow = srcSheet.Cells(srcSheet.Rows.Count, "A").End(-4162).Row ' xlUp\n`;
    code += `    lastCol = srcSheet.Cells(1, srcSheet.Columns.Count).End(-4159).Column ' xlToLeft\n`;
    code += `    \n`;
    code += `    If lastRow > 0 Then\n`;
    code += `        ' Find next paste row in combined sheet\n`;
    code += `        nextRow = destSheet.Cells(destSheet.Rows.Count, "A").End(-4162).Row + 1\n`;
    code += `        If nextRow = 2 And destSheet.Cells(1, 1).Value = "" Then nextRow = 1 ' First sheet placement\n`;
    code += `        \n`;
    code += `        ' Construct copy bounds\n`;
    if (config.hasHeaders && config.skipHeaders) {
      code += `        If nextRow > 1 Then\n`;
      code += `            ' Skip header: Copy from (HeaderRows + 1) to Last Row\n`;
      code += `            If lastRow > headerRowsCount Then\n`;
      code += `                Set copyRange = srcSheet.Range(srcSheet.Cells(headerRowsCount + 1, 1), srcSheet.Cells(lastRow, lastCol))\n`;
      code += `                copyRange.Copy destSheet.Cells(nextRow, 1)\n`;
      code += `                \n`;
      if (config.addSourceColumn) {
        code += `                ' Add tracking column metadata\n`;
        code += `                Dim addedRows As Long\n`;
        code += `                addedRows = lastRow - headerRowsCount\n`;
        code += `                destSheet.Range(destSheet.Cells(nextRow, lastCol + 1), destSheet.Cells(nextRow + addedRows - 1, lastCol + 1)).Value = fileName\n`;
        code += `                If nextRow = 1 Or destSheet.Cells(1, lastCol + 1).Value = "" Then\n`;
        code += `                    destSheet.Cells(1, lastCol + 1).Value = "${config.sourceColumnHeader || "Source_File"}"\n`;
        code += `                End If\n`;
      }
      code += `                sheetsCombined = sheetsCombined + 1\n`;
      code += `            End If\n`;
      code += `        Else\n`;
      code += `            ' First sheet: Copy EVERYTHING including headers\n`;
      code += `            Set copyRange = srcSheet.Range(srcSheet.Cells(1, 1), srcSheet.Cells(lastRow, lastCol))\n`;
      code += `            copyRange.Copy destSheet.Cells(1, 1)\n`;
      code += `            \n`;
      if (config.addSourceColumn) {
        code += `            destSheet.Range(destSheet.Cells(headerRowsCount + 1, lastCol + 1), destSheet.Cells(lastRow, lastCol + 1)).Value = fileName\n`;
        code += `            destSheet.Cells(1, lastCol + 1).Value = "${config.sourceColumnHeader || "Source_File"}"\n`;
      }
      code += `            sheetsCombined = sheetsCombined + 1\n`;
      code += `        End If\n`;
    } else {
      // Just copy directly
      code += `        ' Simple stacking: copy everything\n`;
      code += `        Set copyRange = srcSheet.Range(srcSheet.Cells(1, 1), srcSheet.Cells(lastRow, lastCol))\n`;
      code += `        copyRange.Copy destSheet.Cells(nextRow, 1)\n`;
      if (config.addSourceColumn) {
        code += `        destSheet.Range(destSheet.Cells(nextRow, lastCol + 1), destSheet.Cells(nextRow + lastRow - 1, lastCol + 1)).Value = fileName\n`;
        code += `        If nextRow = 1 Or destSheet.Cells(1, lastCol + 1).Value = "" Then\n`;
        code += `            destSheet.Cells(1, lastCol + 1).Value = "${config.sourceColumnHeader || "Source_File"}"\n`;
        code += `        End If\n`;
      }
      code += `        sheetsCombined = sheetsCombined + 1\n`;
    }
    code += `    End If\n`;
  } else {
    // Separate Worksheets
    code += `Sub IntegrateSheet(srcSheet As Worksheet, fileName As String, filePath As String, destWorkbook As Workbook, ByRef sheetIndex As Long)\n`;
    code += `    Dim copySheet As Worksheet\n`;
    code += `    Dim baseSheetName As String\n`;
    code += `    Dim targetSheetName As String\n`;
    code += `    Dim cleanFileName As String\n`;
    code += `    Dim i As Long\n`;
    code += `    \n`;
    
    code += `    ' Clean file name (remove extension)\n`;
    code += `    cleanFileName = fileName\n`;
    code += `    If InStrRev(cleanFileName, ".") > 0 Then\n`;
    code += `        cleanFileName = Left(cleanFileName, InStrRev(cleanFileName, ".") - 1)\n`;
    code += `    End If\n`;
    code += `    \n`;

    code += `    ' Copy Sheet\n`;
    code += `    srcSheet.Copy After:=destWorkbook.Sheets(destWorkbook.Sheets.Count)\n`;
    code += `    Set copySheet = destWorkbook.Sheets(destWorkbook.Sheets.Count)\n`;
    code += `    \n`;
    code += `    ' Renaming Logic\n`;
    if (config.renameRule === "KEEP") {
      code += `    baseSheetName = srcSheet.Name\n`;
    } else if (config.renameRule === "FILENAME") {
      code += `    baseSheetName = cleanFileName\n`;
    } else if (config.renameRule === "INDEX") {
      code += `    sheetIndex = sheetIndex + 1\n`;
      code += `    baseSheetName = "Sheet_" & sheetIndex\n`;
    } else if (config.renameRule === "PREFIX_INDEX") {
      code += `    sheetIndex = sheetIndex + 1\n`;
      code += `    baseSheetName = "${config.renamePrefix || "Merge_"}" & sheetIndex\n`;
    } else {
      code += `    baseSheetName = cleanFileName & "_" & srcSheet.Name\n`;
    }
    code += `    \n`;

    code += `    ' Clean Excel forbidden characters: : \\ / ? * [ ]\n`;
    code += `    baseSheetName = Replace(baseSheetName, ":", "_")\n`;
    code += `    baseSheetName = Replace(baseSheetName, "\\", "_")\n`;
    code += `    baseSheetName = Replace(baseSheetName, "/", "_")\n`;
    code += `    baseSheetName = Replace(baseSheetName, "?", "_")\n`;
    code += `    baseSheetName = Replace(baseSheetName, "*", "_")\n`;
    code += `    baseSheetName = Replace(baseSheetName, "[", "_")\n`;
    code += `    baseSheetName = Replace(baseSheetName, "]", "_")\n`;
    code += `    \n`;
    code += `    ' Max Excel sheet name size is 31 characters\n`;
    code += `    If Len(baseSheetName) > 31 Then\n`;
    code += `        baseSheetName = Left(baseSheetName, 31)\n`;
    code += `    End If\n`;
    code += `    \n`;

    code += `    ' Guarantee uniqueness (resolve collisions if identical sheet names occur)\n`;
    code += `    targetSheetName = baseSheetName\n`;
    code += `    i = 1\n`;
    code += `    Do While SheetExists(destWorkbook, targetSheetName)\n`;
    code += `        Dim suffix As String\n`;
    code += `        suffix = "_" & i\n`;
    code += `        If Len(baseSheetName) + Len(suffix) > 31 Then\n`;
    code += `            targetSheetName = Left(baseSheetName, 31 - Len(suffix)) & suffix\n`;
    code += `        Else\n`;
    code += `            targetSheetName = baseSheetName & suffix\n`;
    code += `        End If\n`;
    code += `        i = i + 1\n`;
    code += `    Loop\n`;
    code += `    \n`;
    code += `    copySheet.Name = targetSheetName\n`;
    code += `    sheetsCombined = sheetsCombined + 1\n`;
  }
  code += `End Sub\n\n`;

  // --- Helper Function: SheetExists ---
  code += `'====================================================================================\n`;
  code += `' HELPER: CHECK IF SHEET EXISTS IN TARGET WORKBOOK\n`;
  code += `'====================================================================================\n`;
  code += `Function SheetExists(wb As Workbook, sheetName As String) As Boolean\n`;
  code += `    Dim sh As Worksheet\n`;
  code += `    On Error Resume Next\n`;
  code += `    Set sh = wb.Sheets(sheetName)\n`;
  code += `    On Error GoTo 0\n`;
  code += `    SheetExists = Not sh Is Nothing\n`;
  code += `End Function\n`;

  return code;
}

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: "standard_merge",
    title: "Standard Workbook Merger",
    description: "Merges multiple .xlsx files from a single folder into individual tabs in one Workbook, renaming tabs to match their original file names.",
    config: {
      mergeMode: "WORKBOOK",
      recursive: false,
      fileFilter: "*.xlsx",
      sheetFilter: "FIRST",
      renameRule: "FILENAME",
      optScreenUpdating: true,
      optManualCalc: true,
      optDisplayAlerts: true,
      optEnableEvents: false,
      optStatusBar: true,
      errorHandling: "SKIP_LOG",
    },
  },
  {
    id: "recursive_data_stack",
    title: "Recursive Single-Sheet Stacker",
    description: "Scans through folders and subdirectories to stack tables with headers into a single worksheet. Adds a column showing which file each row originated from.",
    config: {
      mergeMode: "WORKSHEET",
      recursive: true,
      fileFilter: "*.xlsx",
      sheetFilter: "ALL",
      hasHeaders: true,
      headerRows: 1,
      skipHeaders: true,
      addSourceColumn: true,
      sourceColumnHeader: "Origin_File",
      optScreenUpdating: true,
      optManualCalc: true,
      optDisplayAlerts: true,
      optEnableEvents: true,
      optStatusBar: true,
      errorHandling: "SKIP_LOG",
    },
  },
  {
    id: "fast_csv_combiner",
    title: "High-Speed CSV Consolidated Stack",
    description: "Reads through hundreds of flat CSV files, stripping headers and stacking rows instantly inside a single workbook. Highly optimized for massive datasets.",
    config: {
      mergeMode: "WORKSHEET",
      recursive: false,
      fileFilter: "*.csv",
      sheetFilter: "FIRST",
      hasHeaders: true,
      headerRows: 1,
      skipHeaders: true,
      addSourceColumn: false,
      optScreenUpdating: true,
      optManualCalc: true,
      optDisplayAlerts: true,
      optEnableEvents: false,
      optStatusBar: false,
      errorHandling: "SKIP_SILENT",
    },
  },
];
