// Storage service – the only place that reads or writes the browser's localStorage.
//
// This prototype has no backend. All working data (proposals, requests, agencies, settings …) is kept
// as one JSON object in localStorage under STORAGE_KEY, so it survives a page refresh.
// When a real backend is added later, only this file (and dataService.js) needs to change:
// loadState() would call the API instead of localStorage, and saveState() would post the changes.

export const STORAGE_KEY = 'hmwssb-wm-react-v4';

// Read the saved state. Returns null when nothing is saved yet (or storage is blocked),
// and the app then starts from the sample data in lib/seed.js.
export function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.draft && saved.proposals) return saved;
  } catch (e) { /* storage not available, or saved text is not valid JSON */ }
  return null;
}

// Save the whole state. Errors (storage full / blocked) are ignored – the app keeps working in memory.
export function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

// Forget everything saved – the next page load starts again from the sample data.
export function clearState() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
}
