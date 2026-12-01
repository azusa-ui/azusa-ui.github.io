// Excel and CSV export. ExcelJS is passed in so the same code runs in the browser and in Node tests.
import { COLUMNS, GROUPS, CLAIM_COLUMNS, SEARCH_COLUMNS, VERDICTS, STRICT_VALUES } from './columns.js';

const argb = (hex) => 'FF' + hex.replace('#', '').toUpperCase();

function listValidation(options) {
  return { type: 'list', allowBlank: true, formulae: ['"' + options.join(',') + '"'] };
}

export function buildWorkbook(ExcelJS, state) {
  const wb = new ExcelJS.Workbook();
  wb.creator = '';
  wb.lastModifiedBy = '';
  wb.title = '';
  wb.company = '';

  // README
  const rd = wb.addWorksheet('README');
  [
    'LITERATURE REVIEW EVIDENCE WORKBOOK',
    'One row per report in Matrix_IMRaD. Fill a row only after reading the full text.',
    'Copy numbers exactly as printed. Never round, convert or estimate. Write "Not reported" or "Unclear" if absent.',
    'Verbatim columns hold sentences copied exactly from the PDF.',
    'Strict_match is set by the verifier (exact match after artefact-only normalisation). A fuzzy score never counts as a pass.',
    'Claim_support_verdict is a human judgement: VERIFIED, PARTIALLY VERIFIED, UNVERIFIED, CONTRADICTED.',
    'Only rows with VERIFIED status may support a sentence in the delivered chapter.',
  ].forEach((t, i) => { rd.getCell(i + 1, 1).value = t; });
  rd.getCell(1, 1).font = { bold: true, size: 12 };
  rd.getColumn(1).width = 130;

  // Matrix
  const mx = wb.addWorksheet('Matrix_IMRaD');
  const groupById = Object.fromEntries(GROUPS.map((g) => [g.id, g]));
  COLUMNS.forEach((c, i) => {
    const col = i + 1;
    const g = groupById[c.group];
    const gc = mx.getCell(1, col);
    gc.value = c.group;
    gc.font = { bold: true, color: { argb: argb(g.color) } };
    const hc = mx.getCell(2, col);
    hc.value = c.key;
    hc.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    hc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb(g.color) } };
    hc.alignment = { wrapText: true, vertical: 'middle' };
    const ic = mx.getCell(3, col);
    ic.value = c.en.hint;
    ic.font = { italic: true, size: 9, color: { argb: 'FF595959' } };
    ic.alignment = { wrapText: true, vertical: 'top' };
    mx.getColumn(col).width = c.type === 'area' ? 34 : 18;
  });
  state.papers.forEach((p, r) => {
    COLUMNS.forEach((c, i) => {
      const v = p.fields[c.key];
      if (v !== undefined && v !== '') mx.getCell(4 + r, i + 1).value = v;
    });
  });
  COLUMNS.forEach((c, i) => {
    if (c.type !== 'select') return;
    for (let r = 4; r <= 500; r++) mx.getCell(r, i + 1).dataValidation = listValidation(c.options);
  });
  mx.views = [{ state: 'frozen', xSplit: 4, ySplit: 3 }];
  mx.getRow(3).height = 62;

  // Claim trace
  const ct = wb.addWorksheet('Claim_Trace');
  CLAIM_COLUMNS.forEach((k, i) => {
    const c = ct.getCell(1, i + 1);
    c.value = k;
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb('#C00000') } };
    ct.getColumn(i + 1).width = k === 'Claim_as_written' || k === 'Verbatim_sentence' ? 50 : 20;
  });
  state.claims.forEach((cl, r) => {
    // Copy identifiers from the linked paper so edits made after linking are not lost.
    const linked = cl.fields._paperId ? state.papers.find((p) => p.id === cl.fields._paperId) : null;
    const fields = linked
      ? { ...cl.fields, Ref_ID: linked.fields.Ref_ID, Author_Year: linked.fields.Author_Year, DOI_or_Link: linked.fields.DOI_or_Link }
      : cl.fields;
    CLAIM_COLUMNS.forEach((k, i) => {
      const v = fields[k];
      if (v !== undefined && v !== '') ct.getCell(2 + r, i + 1).value = v;
    });
  });
  const strictCol = CLAIM_COLUMNS.indexOf('Strict_match') + 1;
  const verdictCol = CLAIM_COLUMNS.indexOf('Claim_support_verdict') + 1;
  for (let r = 2; r <= 300; r++) {
    ct.getCell(r, strictCol).dataValidation = listValidation(STRICT_VALUES);
    ct.getCell(r, verdictCol).dataValidation = listValidation(VERDICTS);
  }
  ct.views = [{ state: 'frozen', ySplit: 1 }];

  // Search log
  const sl = wb.addWorksheet('Search_Log');
  SEARCH_COLUMNS.forEach((k, i) => {
    const c = sl.getCell(1, i + 1);
    c.value = k;
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: argb('#44546A') } };
    sl.getColumn(i + 1).width = k === 'Full_search_string' ? 60 : 20;
  });
  state.searches.forEach((s, r) => {
    SEARCH_COLUMNS.forEach((k, i) => {
      const v = s.fields[k];
      if (v !== undefined && v !== '') sl.getCell(2 + r, i + 1).value = v;
    });
  });
  sl.views = [{ state: 'frozen', ySplit: 1 }];
  return wb;
}

function csvCell(v) {
  let s = v === undefined || v === null ? '' : String(v);
  // Stop spreadsheet programs from running a cell as a formula.
  if (/^[=+@\t\r]/.test(s) || /^-(?![\d.])/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function matrixCsv(state) {
  const head = COLUMNS.map((c) => c.key).join(',');
  const rows = state.papers.map((p) => COLUMNS.map((c) => csvCell(p.fields[c.key])).join(','));
  return '﻿' + [head, ...rows].join('\r\n');
}

// ExcelJS writes "Unknown" as author and "Microsoft Excel" as application. Replace both with blanks.
export async function blankProperties(JSZip, buffer) {
  const z = await JSZip.loadAsync(buffer);
  const core = await z.file('docProps/core.xml').async('string');
  z.file(
    'docProps/core.xml',
    core
      .replace(/<dc:creator>[\s\S]*?<\/dc:creator>/, '<dc:creator></dc:creator>')
      .replace(/<cp:lastModifiedBy>[\s\S]*?<\/cp:lastModifiedBy>/, '<cp:lastModifiedBy></cp:lastModifiedBy>'),
  );
  const app = await z.file('docProps/app.xml').async('string');
  z.file('docProps/app.xml', app.replace(/<Application>[\s\S]*?<\/Application>/, '<Application></Application>').replace(/<Company>[\s\S]*?<\/Company>/, '<Company></Company>'));
  return z.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
