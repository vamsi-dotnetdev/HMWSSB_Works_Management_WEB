// Export helpers: Excel (CSV), Word (.doc from HTML) and print / save as PDF.
// Note: the claude.ai preview blocks downloads and printing; they work when the app runs in a browser.

// In the claude.ai artifact viewer, files are offered through the "downloads" capability;
// in a normal browser, a regular download link is used.
let dlPromise = null;
const getDownloads = () => {
  if (!dlPromise) dlPromise = (window.claude && typeof window.claude.use === 'function') ? Promise.resolve(window.claude.use('downloads')).catch(() => null) : Promise.resolve(null);
  return dlPromise;
};
getDownloads();

export async function save(blob, name) {
  const dl = await getDownloads();
  if (dl) {
    const filename = name.endsWith('.doc') ? name.replace(/\.doc$/, '.html') : name; // .doc is not offered by the viewer; Word opens the .html
    try { await dl.save({ filename, data: blob }); return true; } catch (e) { return false; }
  }
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch (e) { return false; }
}

const cell = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export const downloadCSV = (rows, name) => save(new Blob(['﻿' + rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }), name);

export function downloadWord(el, name) {
  if (!el) return false;
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px 6px}img{height:40px}</style></head><body>${el.innerHTML}</body></html>`;
  return save(new Blob(['\ufeff' + html], { type: 'application/msword' }), name);
}

export function printEl(el) {
  try {
    const w = window.open('', '_blank');
    if (!w) return false;
    w.document.write(`<html><head><title>Print</title><style>body{font-family:Arial,sans-serif;font-size:12px;padding:20px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px 6px;text-align:left}img{height:40px}</style></head><body>${el.innerHTML}</body></html>`);
    w.document.close(); w.focus(); w.print();
    return true;
  } catch (e) { return false; }
}

// Table element -> CSV rows
export function tableRows(table) {
  if (!table) return [];
  return [...table.querySelectorAll('tr')].map((tr) => [...tr.querySelectorAll('th,td')].map((c) => (c.querySelector('input') ? c.querySelector('input').value : c.innerText.replace(/\s+/g, ' ').trim())));
}
