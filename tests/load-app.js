const fs = require('node:fs');
const path = require('node:path');

function makeElement() {
  const noop = () => {};
  // FC-00009: a couple of real code paths (showScheduleUI, parseSchedule's "records
  // loaded" banner) reach into their container via dz.querySelector('h2'/'p') to update
  // a status line, and never null-check the result because that markup is always present
  // in the real static HTML. Everywhere else in index.html, querySelector() results ARE
  // null-checked (`if(existing)...`) and rely on null-when-absent, so only special-case
  // exactly these two always-present structural tags — every other selector keeps
  // returning null exactly as before.
  const STRUCTURAL_CHILD_TAGS = new Set(['h2', 'p']);
  const childCache = new Map();
  return {
    style: {},
    innerHTML: '',
    textContent: '',
    value: '',
    checked: false,
    options: [],
    className: '',
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    dataset: {},
    appendChild: noop,
    removeChild: noop,
    addEventListener: noop,
    removeEventListener: noop,
    querySelectorAll: () => [],
    querySelector: (sel) => {
      if (!STRUCTURAL_CHILD_TAGS.has(sel)) return null;
      if (!childCache.has(sel)) childCache.set(sel, makeElement());
      return childCache.get(sel);
    },
    focus: noop,
    click: noop,
    getContext: () => null,
    setAttribute: noop,
    getAttribute: () => null,
  };
}

function loadApp(opts) {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!match) throw new Error('Could not find inline <script> in index.html');

  let js = match[1];
  const initIdx = js.indexOf('// INIT');
  if (initIdx > 0) js = js.slice(0, initIdx);

  const noop = () => {};
  // Elements are cached per-id so tests can render (e.g. renderFlags/renderIntake) and then
  // inspect the resulting innerHTML on the same fake node, instead of getting a fresh throwaway
  // element on every call. Existing tests never relied on fresh-each-time semantics.
  const elementCache = new Map();
  const fakeDoc = {
    getElementById: (id) => {
      if (!elementCache.has(id)) elementCache.set(id, makeElement());
      return elementCache.get(id);
    },
    querySelectorAll: () => [],
    querySelector: () => null,
    createElement: () => makeElement(),
    body: { appendChild: noop, removeChild: noop },
    addEventListener: noop,
    removeEventListener: noop,
  };

  // FC-00012: exports (_exportExcel) apply per-entity color fills to cells and rely on
  // real column widths, so this mock has to actually record row/cell state instead of
  // returning no-ops. `sheet.rows` is a 1-indexed array of row records (each row record
  // is a 1-indexed array of cell records: { value, fill, font, alignment, border, numFmt }),
  // and `sheet.colWidths` is a 1-indexed array of widths set via `getColumn(i).width = w`.
  function makeCell() {
    return { value: undefined, font: {}, alignment: {}, fill: {}, border: {}, numFmt: '' };
  }
  function workbookSheet() {
    // rows[0] is unused (ExcelJS rows are 1-indexed); rows[1] is the first added row.
    const rows = [null];
    const colWidths = []; // colWidths[colNumber] = width, 1-indexed
    const merges = [];
    const hiddenCols = []; // FC-00077: hiddenCols[colNumber] = true for a hidden column
    const sheet = {
      rows,
      colWidths,
      merges,
      hiddenCols,
      addRow(values) {
        const cells = [undefined]; // 1-indexed within the row too
        (values || []).forEach((v, i) => {
          const cell = makeCell();
          cell.value = v;
          cells[i + 1] = cell;
        });
        rows.push(cells);
        const rowNumber = rows.length - 1;
        const rowApi = {
          number: rowNumber,
          font: {},
          height: 0,
          getCell(ci) {
            if (!cells[ci]) cells[ci] = makeCell();
            return cells[ci];
          },
          eachCell(fn) {
            for (let ci = 1; ci < cells.length; ci++) {
              if (cells[ci] === undefined) continue;
              fn(cells[ci], ci);
            }
          },
        };
        return rowApi;
      },
      mergeCells(r1, c1, r2, c2) {
        // Real ExcelJS throws when a range overlaps one already merged; mirror that so a
        // double merge fails in tests instead of only in the browser.
        const hit = merges.some(([a, b, c, d]) => r1 <= c && a <= r2 && c1 <= d && b <= c2);
        if (hit) throw new Error('Cannot merge already merged cells');
        merges.push([r1, c1, r2, c2]);
      },
      getColumn(i) {
        return {
          get width() { return colWidths[i]; },
          set width(w) { colWidths[i] = w; },
          get hidden() { return !!hiddenCols[i]; },
          set hidden(h) { hiddenCols[i] = !!h; },
        };
      },
      columns: [],
      views: [],
      pageBreaks: [], // FC-00080: rows a printed page breaks after
    };
    return sheet;
  }

  // FC-00009: a real (in-memory) localStorage-shaped store shared by the bare `localStorage`
  // binding and `window.localStorage` — index.html's _prefGet/_prefSet/_prefRemove read/write
  // through `window.localStorage`, so tests need that path wired to something real (not the
  // no-op stub) to simulate an API key being present/absent.
  const prefStore = new Map();
  const localStorageMock = {
    getItem: (k) => (prefStore.has(k) ? prefStore.get(k) : null),
    setItem: (k, v) => { prefStore.set(k, String(v)); },
    removeItem: (k) => { prefStore.delete(k); },
  };

  const sandbox = {
    document: fakeDoc,
    window: { scrollX: 0, scrollY: 0, scrollTo: () => {}, jspdf: null, localStorage: localStorageMock }, // .jspdf wired to sandbox.jspdf below
    console,
    setTimeout,
    clearTimeout,
    alert: noop,
    confirm: () => true,
    prompt: () => '',
    // FC-00016: thumbnail caching (job._thumbUrl) and clearIntake's revoke-on-wipe path
    // both need to be observable from tests, so this mock returns a fresh, unique URL per
    // createObjectURL() call (instead of a constant 'blob:') and records every
    // revokeObjectURL() call on __revokedObjectUrls (attached to sandbox below) for
    // assertions.
    URL: (() => {
      let counter = 0;
      const revoked = [];
      return {
        createObjectURL: (blob) => `blob:mock-${++counter}`,
        revokeObjectURL: (url) => { revoked.push(url); },
        __revoked: revoked,
      };
    })(),
    Blob: class { constructor() {} },
    FileReader: class {
      constructor() { this.onload = null; this.onerror = null; this.result = null; }
      readAsArrayBuffer() {}
      // FC-00009: prepareImageForOcr() falls back to fileToBase64() (which uses
      // readAsDataURL) whenever createImageBitmap isn't available — true in this Node
      // sandbox — so schedule/timecard OCR tests need a real (if minimal) data URL here
      // rather than a no-op, or every OCR test would hang waiting on onload.
      readAsDataURL(file) {
        const b64 = (file && typeof file.__testBase64 === 'string') ? file.__testBase64 : 'ZmFrZQ==';
        this.result = 'data:' + ((file && file.type) || 'image/jpeg') + ';base64,' + b64;
        if (this.onload) this.onload({ target: this });
      }
    },
    fetch: async () => ({ ok: true, json: async () => ({}) }),
    crypto: { subtle: { digest: async () => new ArrayBuffer(32) } },
    TextEncoder: class { encode() { return new Uint8Array(0); } },
    ExcelJS: {
      Workbook: class {
        constructor() {
          this.creator = '';
          this.description = '';
          this.worksheets = [];
          this.calcProperties = {};
          this.xlsx = { writeBuffer: async () => new ArrayBuffer(0) };
          // FC-00012: tests need to inspect the workbook an export just built (fills,
          // column widths, cell values) — track the most recently constructed one on
          // the sandbox so it's reachable from the returned API as __lastExcelWorkbook.
          sandbox.__lastExcelWorkbook = this;
        }
        addWorksheet(name) {
          const ws = workbookSheet();
          ws.name = name;
          this.worksheets.push(ws);
          return ws;
        }
      }
    },
    XLSX: { read: () => ({ SheetNames: [], Sheets: {} }), utils: { sheet_to_json: () => [] } },
    jspdf: null, // replaced below with a real (recording) mock
    sessionStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    localStorage: localStorageMock,
    navigator: {},
    location: { reload: noop },
  };
  // FC-00015: _exportPdf drives jsPDF + the autoTable plugin directly (doc.autoTable(...)).
  // The mock records every autoTable() call's options (most importantly `didParseCell`,
  // which _exportPdf uses to paint per-entity palette fills) plus every simulated cell it
  // parses through that hook, so tests can assert the exact fillColor applied per row/col
  // without a real PDF renderer. `sandbox.__lastAutoTableCalls` accumulates one entry per
  // doc.autoTable() call across the life of a single loaded app instance.
  sandbox.__lastAutoTableCalls = [];
  function makeJsPdfDoc(opts) {
    const calls = sandbox.__lastAutoTableCalls;
    let pages = 1, cur = 1;
    const doc = {
      __opts: opts,
      __texts: [], // FC-00082: [{page, text}] for every doc.text()
      internal: { pageSize: { getWidth: () => 792, getHeight: () => 612 } },
      setFont: noop,
      setFontSize: noop,
      setTextColor: noop,
      text(t) { doc.__texts.push({ page: cur, text: String(t) }); },
      addPage() { pages++; cur = pages; },
      getNumberOfPages: () => pages,
      setPage(i) { cur = i; },
      save: noop,
      output: () => new ArrayBuffer(8), // FC-00040: Downloads capture PDFs as bytes
      autoTable(tableOpts) {
        // Simulate autoTable's own didParseCell invocation: for every head + body cell it
        // calls the hook with a `data` object shaped like { section, row, column, cell }
        // so _exportPdf's hook can inspect/mutate cell.styles.fillColor exactly as it would
        // against the real plugin.
        const parsedCells = [];
        const invoke = (section, rowIndex, sourceRow) => {
          (sourceRow || []).forEach((raw, colIndex) => {
            const cell = {
              raw,
              styles: (raw && typeof raw === 'object' && raw.styles) ? Object.assign({}, raw.styles) : {},
            };
            const data = {
              section,
              row: { index: rowIndex, raw: sourceRow },
              column: { index: colIndex },
              cell,
            };
            if (typeof tableOpts.didParseCell === 'function') tableOpts.didParseCell(data);
            parsedCells.push({ section, rowIndex, colIndex, fillColor: cell.styles.fillColor, fontStyle: cell.styles.fontStyle });
          });
        };
        (tableOpts.head || []).forEach((r, i) => invoke('head', i, r));
        (tableOpts.body || []).forEach((r, i) => invoke('body', i, r));
        calls.push({ options: tableOpts, parsedCells, doc });
        doc.lastAutoTable = { finalY: (tableOpts.startY || 56) + 100 };
        return doc;
      },
      lastAutoTable: { finalY: 56 },
    };
    return doc;
  }
  sandbox.jspdf = { jsPDF: function jsPDF(opts) { return makeJsPdfDoc(opts); } };
  sandbox.window.jspdf = sandbox.jspdf; // _exportPdf reads window.jspdf.jsPDF, not the bare `jspdf` binding

  sandbox.__revokedObjectUrls = sandbox.URL.__revoked;
  sandbox.global = sandbox;
  sandbox.globalThis = sandbox;

  const returnApi = `
    return {
      DAYS, DAY_SHORT,
      session,
      entities,
      setTab,
      getCurrentTab,
      renderIntake,
      renderPayroll,
      renderFlags,
      renderTable,
      switchEntity,
      addEntity,
      renderPayrollEntityContent,
      renderPayrollExportPreviewHtml,
      renderFc00013PreviewPanel,
      _fc13PreviewModel,
      _fc13ModelTableHtml,
      _fc24MakeCopy,
      _fc24RefreshCopy,
      _fc24DiscardCopy,
      _fc24EditCell,
      _fc24GetScratch, _fc24Upgrade,
      _fc24ScratchPanelHtml,
      _fc24CellFromText,
      _fc24ExportScratchExcel,
      _fc24ExportScratchPdf,
      actualDays,
      wageRates,
      wageBlank,
      payMethod,
      splitAmounts,
      flatWages,
      flatWagesDisplayNames,
      breakOverrides,
      rosterActive,
      rosterAliases,
      entityPalettes,
      PAYROLL_SETTINGS_HEADERS,
      PAYROLL_SETTINGS_BREAK_HEADERS,
      setTestMode,
      dispatch,
      revert,
      recompute,
      ensureRosterRecord,
      getRosterRecord,
      wKey,
      roundCash,
      roundDeposit,
      _computeBothBreakdown,
      computePayBreakdown,
      computePayrollForEntity,
      getBreakOverride,
      setBreakOverride,
      clearBreakOverride,
      hasAnyBreakOverrides,
      clearAllBreakOverridesForEntity,
      getPayMethod,
      setPayMethod,
      getSplitDeposit,
      getSplitMeta,
      setSplitDeposit,
      clearSplitDeposit,
      sortRowsByPayType,
      _payTypeRankForRow,
      _paytypeExportSortFn,
      _filterRowsForKind,
      methodLabel,
      _gatherPayrollSettingsRows,
      _ingestPayrollSettings,
      isRosterActive,
      setRosterActive,
      setRowActive,
      _inactiveExclusionSummary,
      getFinalPassMethod,
      setFinalPassMethod,
      getRosterNotes,
      setRosterNotes,
      getAliases,
      setAliases,
      validateAlias,
      resolveAlias,
      matchEmployeeName,
      _aliasNorm,
      getFlatWageRows,
      OLD_EMP_ID_RE,
      NEW_EMP_ID_RE,
      migrateLegacyEmployeeIds,
      _migrateRecordId,
      _mintEmployeeId,
      _resolveEntityCode,
      _syncEntityCode,
      _entityCodeFor,
      hasDuplicateNames,
      getDuplicateEntities,
      anyDuplicateNames,
      isDuplicateNameFor,
      _duplicateGroupsForEntity,
      _duplicateEntityNameList,
      renameEmployeeViaDispatcher, _fc7StartNameEdit,
      readTableState,
      openRenameEmployeeModal,
      _dupFlagHtml,
      _dupBannerHtml,
      _nameWithId,
      _employeeIdFor,
      exportPayrollSettingsExcel,
      exportActualsIntakeExcel,
      _exportExcel,
      exportCashExcel,
      exportDepositExcel,
      exportCombinedExcel,
      exportTimecardExcel,
      exportEmployee,
      exportManager,
      switchEntity,
      exportActualsIntakePdf,
      exportFullExcel,
      exportPayrollCalcExcel,
      _exportPdf,
      exportCashPdf,
      exportDepositPdf,
      exportCombinedPdf,
      exportTimecardPdf,
      exportPayrollCalcPdf,
      exportFullPdf,
      _argbToRgbTriplet,
      FC12_PALETTES,
      _fc12PaletteFor,
      _applyEntityPalette,
      FC14_PRESETS,
      FC14_PRESET_NAMES,
      FC14_DEFAULT_PRESET_BY_CODE,
      _paletteForEntity,
      getEntityPalette,
      setEntityPalette,
      FC19_LEGACY_PRESET_NAMES,
      _fc19ResolveLegacyPresetName,
      _fc19ArgbToCss,
      _fc19PaletteOptionHtml,
      _fc19PalettePickerHtml,
      _fc19CloseAllPalettePickers,
      _fc19TogglePalettePicker,
      _fc19PickPalette,
      _fc19PalettePickerTriggerKeydown,
      _collectExportData,
      _columnsFor,
      xlMoney,
      xlHours,
      _cellValue,
      _cellText, _fmtUsd, xlMoneySigned,
      showToast,
      _rosterKey,
      _withSessionMutation,
      ensureIntakeState,
      processReviewRow,
      _findJobForRow,
      _thumbUrlForJob,
      _thumbCellHtml,
      _revokeThumbUrlsForJobs,
      openImgModal,
      closeImgModal,
      runOcrForEntity,
      addIntakeFiles,
      clearIntake,
      approveReviewRow,
      unapproveReviewRow,
      updateReviewField,
      updateReviewFieldLight,
      commitDateInput,
      commitTimeInput,
      findReviewRow,
      renderReviewTableHtml,
      refreshReviewTable,
      _ingestActualsIntakeRows,
      importActualsIntakeFile,
      _prefGet,
      _prefSet,
      _prefRemove,
      parseSchedule,
      handleFile,
      startBlank,
      renderScheduleContent,
      showScheduleUI,
      callGeminiVisionJson,
      ocrImage,
      schedulePrompt,
      ocrScheduleImage,
      scheduleOcrJsonToRows,
      runScheduleOcrForEntity,
      handleSchedulePasteEvent,
      pasteScheduleImage,
      OCR_RETRY_DELAY_MS,
      OCR_MAX_AUTO_ATTEMPTS,
      tcPrompt,
      ecPrompt,
      _correctOcrYear,
      _ocrYearGuidance,
      _setOcrTodayForTests,
      schedLabelToIso,
      syncActualsFromReview,
      retryOcrJob,
      rerunOcrForImage,
      rerunOcrForRow,
      _pickRowReread,
      renderOcrFileList,
      undoCheckpoint,
      getCheckpoints,
      historyRows,
      revertFromHistory,
      canRevertEntry,
      removeEntity,
      _captureState,
      _stateSig,
      toggleIgnoreEmployee,
      approveAllForEmployee,
      unapproveAllForEmployee,
      approveAll,
      unapproveAll,
      deleteReviewRow,
      addManualRow,
      handleTimeInput,
      openHistory,
      closeHistory,
      renderHistoryPanel,
      reloadSchedule,
      _withCheckpoint,
      setPayMethod,
      CHECKPOINT_LIMIT,
      _rerenderAll,
      importPayrollSettingsFile,
      buildSnapshot,
      saveSnapshot,
      openSnapshotData,
      openSnapshotFile,
      reattachImages,
      missingImages,
      hasUnsavedChanges,
      _onBeforeUnload,
      _fileStem,
      _validateSnapshot,
      SNAPSHOT_VERSION,

      loadLastWeekSnapshot,
      weekOverWeek,
      clearLastWeek,
      renderWowPanel,
      getToolSetting,
      setToolSetting,
      _ingestToolSettings,
      _wowCollect,
      setRereadChoice,
      rereadChooseAll,
      applyReread,
      discardReread,
      editedBoxes,
      _isManualPair,
      mergePlan,
      mergeRows,
      splitRow,
      toggleRowSelect,
      selectedRowIds,
      openMergePreview,
      confirmMerge,
      clearRowSelection,
      MERGE_MAX_PAIRS,
      stageSettingsData,
      applyStagedSettings,
      cancelStagedSettings,
      stageSkipRow,
      stageEntityChoice,
      checkPendingSettings,
      pendingSettings,
      skipPendingSettings,
      onEntityNameChange,
      DOWNLOADS,
      downloadFileNames,
      downloadStatus,
      setDownloadTick,
      buildSelectedDownloads,
      downloadSelected,
      downloadZip,
      setEntityFileLabel,
      renderDownloadsPanel,
      setExportNameScope,
      setExportNameMode,
      exportNameMode,
      exportNameScope,
      _makeNameFormatter,
      addNewEmployee, reactivateFromReview, _unrecognizedGroups, _registeredOffSchedule, _registeredOffScheduleList, _rateMissingNames,
      _openFileEntities, _closeOpenedEntities, renderSettingsFirstBar, skipSettingsFirst, _settingsLoadedThisSession, _learnSpelling, _archivedMatch, updateReviewField, matchEmployeeName,
      reviewBucketKey, _personNameOnEntity, _schedNameForPerson, _empIdText, _isIdPending, _dropBlankRecords, _fileMatchFor,
      unpaidReviewRows, leftOutRowsFor, setRowLeftOut, setRowPayOutside, setRowPaidBeforeOk, paidBeforeRecord, paidBeforeRowsFor, _paidOutRecords, _paidOutSettingsRows, _paidOutThisRun, _paidOutValue, _parsePaidOutValue, _isFinalPay, _paysThisRun, _runLabel, payGateApprove, payGateLeaveOut, payGateApproveAll, payGateCancel, payGateGoToRow, payGateIsOpen, _payGateHtml, _leftOutNoteText,
      hoursFormat, setHoursFormat, _chipHours, fmtHrs, fmtHmm, fmtHrsWords, fmtHrsLong, fmtHrsCell, _dayHeadHtml, dayBreakLine, renderPayDayCell, _isoDayLabel, _rowWorkedMinutes,
      punctualityFlags, _punctGroups, scheduledNoPunchDays, entityStats, renderStatsTable, _statsCells, _writeStatsSheet, setPayrollSubTab, STATS_HEADERS,
      semiRunInfo, isSemiMonthly, semiPaidThisRun, semiWeeklyCost, semiDailyCost, setSemiPaidForRow, setRowType, entityLaborCost, renderLaborCostPanel, _allocCents, semiMonthly, semiPaid, _flatRowsForTest: () => _flatRows,
      weekDropAddFiles, weekDropFromInput, weekDropProgress, _weekDropBarHtml, weekDropShowMe, _wdOpening, _wdOpen, ocrParallel, setOcrParallel, _parseOcrParallel, _isRateLimitErr, _ocrRunRateLimited, _ocrRunHtml, scrollToReviewDay, mixedDropFromInput, runOcrForEntity, getOcrRun: () => _ocrRun, _prefGet, _prefSet, folderEntityIdx, _entityFolderOf, weekDropSetKind, weekDropSetEntity, weekDropMapFolder, weekDropRemove, weekDropCancel, weekDropBlockers, weekDropStartOcr, _weekDropHtml, _setClassifierForTests, getWeekDrop: () => _weekDrop, getWdLastChanged: () => _wdLastChanged, _ocrRunPlan, _ocrRunStart, _ocrRunProgress, _ocrRunEntityDone, _ocrRunFinish, closeOcrRunBar, renderIntake,
      copyLastWeekSchedule, _schedulesFromSnapshot, loadLastWeekSnapshot, setLastWeekSchedules: (v) => { _lastWeekSchedules = v; },
      // FC-00054..FC-00060
      commitDateInput, commitTimeInput, from12h, to12h, _noteNextBox, refreshReviewTable, approveAll, _boxByHand, _boxByHandTitle,
      _reviewWeekIsos, _intakeHours, _intakePersonHours, _actualDaysFromRows, addManualRow, addManualRowForDay, _addedNewOffSchedule,
      openNewEmployeeDialog, closeNewEmployeeDialog, setNewEmpField, createNewEmployeeFromDialog, previewNextEmployeeId, newEmployeeFullName, _idHighWater, _toolSettingsRows, _renumberProvisionalIds,
      _boxEdited, _sameClockMin, mixedDropFromInput, getNewEmp: () => _newEmp, _setPtrDown: (v) => { _ptrDown = !!v; }, _flushDeferredReviewRefresh, getRefocusKey: () => _refocusKey,
      setSettingsBreaksPref: (v) => { _settingsBreaksPref = !!v; },
      entityCostGrid, payrollGridView, setPayrollGridView, renderPayrollCostGrid,
      setCombinedEntity, combinedScopeIds, exportCardNow, _buildFiles, _syncDownloads, _reportTitle, _withExportScope, getExportScope: () => _exportScope,
      // FC-00070 to FC-00075
      collectAllFlags, _toolSettingLabel, _normalizePayMethod, PAYTYPE_SORT_ORDER, retryAllFailedOcr, _isCreditsErr, _failedOcrCount, _failedOcrJobs, OCR_CREDITS_MSG, renderOcrFileList, _applyDepositOt, setReportFinalDiff, reportShowsFinalDiff, _setCombinedLayout, COMBINED_XL_WIDTHS, COMBINED_PDF_WIDTHS, _withoutExec, _reportModel, _reportSortFn, _reportColKeyOf, acctSelfCheck, stopBonus, exportToolSettingsExcel, _importToolSettingsWb, registerWeekStatus, _setRegisterLoaded, _registerWeekLine, _toolSettingsRows, _registerIdRows, _readRegisterInfo, _tngBrowserHigh, getRegLoaded: () => _regLoaded, THIS_WEEK_HEADERS, _bonusRowsForFile, _runWeekStart, _bonusCounts, _bonusWeekText, _isoOfCell, _fxPayBlock, _reportIsMgmt, REPORT_COLORS, _bandOf, setPayMethodForRow,
      payDates, setPayDateByHand, _setPayDate, _payDatesLine, _fmtPayDate, _fridayAfter, _runWeekIsos, getAcctField, setAcctField, _normAcctType,
      acctFileModel, exportAccountantFile, exportAccountantPdf, acctTieOut, _acctData, _acctSpec, _acctLine, getAcctWeekNote, setAcctWeekNote, ACCT_COLS,
      _acctStatusReasons, _acctCardHtml, _personFields,
      _downloadsHtml, noSchedRecords, isNoSched, noSchedStatus, noSchedStatusText, noSchedUnchecked, _nsReminderText, _nsReminderHtml, keepNoSched, setNoSchedSkip, setNoSchedAmount, setNoSchedMethod, setNoSchedDeposit, setNoSchedActive, addNoSchedPerson, _noSchedSectionHtml, _nsSkipped, _nsWeekKey, getFlatWageRows,
      // FC-00085
      shortWeekInfo, _bothFor, setShortWeekChoice, shortWeekList, shortWeekUndecided, _shortWeekHtml, _swKey, acctBlockers, _acctCheckOrBail, getDepositEntityId, getDepositEntityName, depositElsewhere, setDepositEntity, _entityFromSection, _anyDepositElsewhere, rateConflicts, setPersonRate, _rateConflictHtml, _spreadRate, _rateSiblings, punchedBreakMin, breakSummary, _breakRowHtml, setWage,
      // FC-00086
      registerPeople, _registerVisiblePeople, _setRecordName, setPersonField, getPersonField, setPersonActive, regSetRate, regSetMethod, regSetPay, regSetFlat, regSetDeposit, regSetMgmt, regSetDepEnt, regSetNoSched, regToggleEntity, regAddEmployee, _regAddFromForm, registerFlatRows, REGISTER_COLS, _STAGE_FIELD_LABEL, _historyField,
      // FC-00087
      displayNameOf, displayNameForRecord, _resolveRecordNoMint, _savedNameFor, _makeNameFormatter, _makeSavedNameFormatter, inlineEditableNameHtml, renderPayrollInfoChips, entityStats, renderStatsTable, entityLaborCost, renderLaborCostPanel, weekOverWeek, unpaidReviewRows, _payGateHtml, _weekFilterBannerHtml, renderReviewTableHtml, _columnsFor,
      // FC-00088
      _tngFreshRisk, _tngFreshWarning, _okToIssueTngIds, _registerWeekLine, _noteBrowserTngHigh, _tngBrowserHigh, exportRegisterCsv, exportRegisterPdf,
      // FC-00089
      noSchedOnPayroll, _payrollEmpCount, _nsPayRow, _nsPaysText, _nsPayrollSectionHtml, _nsPayrollCards, _nsPayrollChipsHtml, _nsPayrollReminderHtml, renderPayrollEntityTabBar, switchPayrollEntity,
      // FC-00090
      _stemFileName, exportToolSettingsExcel,
      // FC-00100, FC-00101, FC-00102, FC-00103, FC-00104
      _collectReportData, payrollRptChoice, setPayrollRptChoice, _normPayrollRpt, markNotSamePerson, _notSamePair, _setNotSame,
      _xlTidySheet, _xlTidyWorkbook, _xlBuffer, _xlCellText, _xlHeaderRow,
      _normDepHours, depositHoursOf, setDepositHours, regSetDepHours, _hoursCap, getSplitMeta, _computeBothBreakdown, _fxDeposit, _fxCash, _acctLine,
      _normMgmt, _roleLabel, isExecutive, roleOf, setRole, regSetRole, _roleSelectHtml, _reportModel, _acctSpec, PAYROLL_SETTINGS_HEADERS,
      // FC-00113 to FC-00120
      payDatesShown, setPayDatesShown, _reportDatesLine, _ingestToolSettings, renderFc00013PreviewPanel, previewTotals, _pvControlsHtml, payCardKey, setPayCardKey, renderDownloadsPanel, _syncDownloads, exportCardNow, defaultPacketName, packetName, setPacketName, packetPlan, buildPacketFiles, downloadPacket, buildSnapshot, openSnapshotData, guideStatus, guideTick, guideOn, setGuideMode, toggleGuideMode, _guideHtml, renderGuide, currentTheme, toggleTheme, applyTheme, openReadme, closeReadme, setPayDateByHand,
      // FC-00137, FC-00138
    regToggleOpen, regOpenAll, renderRegister, setRegisterFilter, registerPeople, previewTotals, _fmtUsd,
    // FC-00132 to FC-00136
    newEmpDefaultDisplay, newEmpDisplayName, payrollSortModeOf, setPayrollSortMode,
    // FC-00121 to FC-00131
      dayTilesData, _dayTilesHtml, _pvViewLabel, _pvTotalsHtml, _settingsAdvancedHtml, renderSettingsAdvanced, _tabGuideHtml, renderTabGuides, applyBreakAll, _breakAllHtml, intakeProgress, setIntakeEntity, _intakeTabsHtml, renderIntake, renderReviewSummary, startNewWeekFromSnapshot, _carryFromSnapshot, _noteBlankState, fileLabelState, _markSaved, EXP_ORDER, PACKET_FOLDERS, getUndoLabel: () => (session.checkpoints||[]).slice(-1)[0], getActiveIntakeIdx: () => activeIntakeIdx, setDirty: v => { _dirty = v; }, getDirty: () => _dirty,
      // FC-00112
      _reportData, _payOnlyRows, _reportBonusModel, _bonusModel, _bonusFlatRows, _bonusPreviewModel, bonusHiddenIds, isBonusHidden, setBonusHidden, getToolSetting, _toolSettingsRows, ACCT_COLS, AC, acctSelfCheck, acctTieOut, _acctData, exportAccountantFile, exportAccountantPdf, renderPayrollExportPreviewHtml,
      // FC-00111
      _normAcctAmt, _normWeekIso, acctOverrideSetting, acctOverrideOf, _anyAcctOverride, setAcctOverride, regSetAcctAmt, regSetAcctFrom, _withAcctOverride, _fxAcctOverride, payParts, _reportLayoutKeys,
      // FC-00105 to FC-00109
      BONUS_PAY_LABEL, _acctBonusNotes, setPersonWeekNote, personWeekNote, _regWeekNoteHtml, previewNextTngId, _numberOnAdd, giveTngIdNow, giveTngIdById, giveTngIdForRecord, _newEmpPreviewHtml, refreshAllExportCards,
      // FC-00092
      ACCT_FILE_CHOICES, _normAcctFile, acctFileChoice, setAcctFileChoice, _regAcctFileSel, _acctZeroLine, _acctAbsentRow, _acctTieText, _acctPreviewModel,
      // FC-00093
      EXP_CARD_ROWS, payDateText, _payDatesBarHtml, _acctDatesLine, _expStatusHtml, _expCardHtml, refreshExportCard, defaultFileBase, exportFileBase, fileNameEdited, setExportFileName, resetExportFileName, _cleanFileBase,
      // FC-00094
      tngIdText, _idsCellHtml, IDS_HEAD, renderPayrollCalc, renderTimeCardData, renderPayrollGrid,
      // FC-00095
      imageColourShare, imageKindFromShare, localImageKind, classifyTimecardImage, IMG_SORT_EC_MIN, IMG_SORT_TC_MAX,
      // FC-00091
      _keepPlace, _kpWrap, _kpHold, _kpKey, _kpFind, _kpNoteScroll, getKpMove: () => _kpMove, getKpPending: () => _kpPending,
      // FC-00079
      addBonus, updateBonus, removeBonus, setBonuses, getBonuses, bonusesThisRun, bonusTotals, payParts, openBonusEditor, closeBonusEditor, renderBonusPanel, _ingestBonusRows, _bonusInWeek,
      // FC-00078
      assignTngIds, setRegisterFilter, tngOf, isManagement, setManagement, linkSamePerson, unlinkPerson, samePersonCandidates, registerRows, renderRegister, exportRegisterCsv, exportRegisterPdf, _checkRegisterAge, _registerIsOlder, _resolveEntityCode, _tngHighWater, _personRecords, TNG_ID_RE,
      // FC-00077
      reportColumns, setReportColumns, setReportColumnOn, moveReportColumn, resetReportColumns, _reportColsParse, _reportColsFormat, _reportLayoutKeys, REPORT_COL_KEYS, COMBINED_HIDDEN, _reportColsBarHtml, _rcDragStart, _rcDragOver, _rcDrop, _rcDragEnd, _rowPayDateText, _COMBINED_COL_DEFS,
      COMBINED_COLS, COMBINED_HEADERS, _writeHoursDetailSheet, _fc13PreviewModel, setPreviewKey, _unconfirmedNamesRaw, STATS_XL_HEADERS,
      _gatherActualsIntakeRows, _writeActualsIntakeSheet, ACTUALS_INTAKE_HEADERS, _isoToExcelDate,
      getActiveEntityIdx: () => activeEntityIdx,
      getStaged: () => _staged,
      getCurrentTabName: () => currentTab,
      getScratch: () => _fc24Scratch,
    };
  `;

  const keys = Object.keys(sandbox);
  const fn = new Function(...keys, `with(arguments[arguments.length - 1]) { ${js}; ${returnApi} }`);
  const api = fn.apply(null, keys.map(k => sandbox[k]).concat([sandbox]));
  api.__sandbox = sandbox;
  Object.defineProperty(api, '__lastExcelWorkbook', { get: () => sandbox.__lastExcelWorkbook });
  Object.defineProperty(api, '__lastAutoTableCalls', { get: () => sandbox.__lastAutoTableCalls });
  Object.defineProperty(api, '__revokedObjectUrls', { get: () => sandbox.__revokedObjectUrls });
  // FC-00050: names print FIRST LAST by default. Tests written for the saved spelling ask for it.
  if (opts && opts.savedNames) api.session.toolSettings = Object.assign(api.session.toolSettings || {}, { 'names:all': 'saved' });
  return api;
}

function clearObject(obj) {
  Object.keys(obj).forEach(k => delete obj[k]);
}

function resetToSingleEntity(api, entity = {}) {
  api.entities.length = 0;
  api.entities.push({
    id: entity.id ?? 0,
    name: entity.name ?? 'Test Entity',
    employees: entity.employees ?? [],
    dateLabels: entity.dateLabels ?? ['', '', '', '', '', '', ''],
    newDateLabels: ['', '', '', '', '', '', ''],
    newWeekStartVal: '',
    breakMinutes: entity.breakMinutes ?? 0,
    breakMinutesSet: entity.breakMinutesSet ?? false,
    actualDays: entity.actualDays ?? [],
    intake: entity.intake ?? null,
  });
  api.actualDays.length = 0;
  clearObject(api.session.roster.byId);
  clearObject(api.session.roster.keyToId);
  api.session.log.length = 0;
  api.session.seq = 0;
  [
    api.wageRates,
    api.wageBlank,
    api.payMethod,
    api.splitAmounts,
    api.flatWages,
    api.flatWagesDisplayNames,
    api.breakOverrides,
    api.rosterActive,
    api.rosterAliases,
    api.entityPalettes,
  ].forEach(clearObject);
  return api.entities[0];
}

module.exports = { loadApp, resetToSingleEntity, clearObject };
