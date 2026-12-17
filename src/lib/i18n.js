// Whole-site translation (English → Telugu / Urdu).
// The screens are written in English. When another language is chosen, this translator swaps every
// interface text on the page (and every text that appears later) using the dictionaries in src/i18n/.
// Data such as names of works, SoR item descriptions, IDs, amounts and dates stays as entered.
// Numbers inside a sentence are kept: dictionary keys use '#' where a number appears.
// Urdu switches the page to right-to-left.

import { useEffect } from 'react';
const DICTS = {};
const NUM = /₹?\d[\d,]*(?:\.\d+)?/g;
const ATTRS = ['placeholder', 'aria-label', 'title', 'label'];
const SKIP = 'script,style,textarea,.leaflet-tile-container,[data-notr]';

// Translate one string; null when there is no translation
function tr(dict, text) {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  const core = m[2].replace(/\s+/g, ' ');
  if (!core) return null;
  if (dict[core]) return m[1] + dict[core] + m[3];
  const nums = core.match(NUM);
  if (!nums) return null;
  const t = dict[core.replace(NUM, '#')];
  if (!t) return null;
  let i = 0;
  return m[1] + t.replace(/#/g, () => (i < nums.length ? nums[i++] : '#')) + m[3];
}

// original English text / attribute values, and the value we last wrote
const TEXT = new WeakMap();
const ATTR = new WeakMap();
let dict = null;

function doText(n) {
  const cur = n.nodeValue;
  let s = TEXT.get(n);
  if (!s || cur !== s.set) { s = { orig: cur, set: cur }; TEXT.set(n, s); }
  const out = dict ? (tr(dict, s.orig) ?? s.orig) : s.orig;
  s.set = out;
  if (out !== cur) n.nodeValue = out;
}

function doAttrs(el) {
  let map = ATTR.get(el);
  for (const a of ATTRS) {
    if (!el.hasAttribute(a)) continue;
    if (a === 'label' && el.tagName !== 'OPTGROUP') continue;
    const cur = el.getAttribute(a);
    if (!map) { map = {}; ATTR.set(el, map); }
    let s = map[a];
    if (!s || cur !== s.set) { s = { orig: cur, set: cur }; map[a] = s; }
    const out = dict ? (tr(dict, s.orig) ?? s.orig) : s.orig;
    s.set = out;
    if (out !== cur) el.setAttribute(a, out);
  }
}

function walk(root) {
  if (!root) return;
  if (root.nodeType === 3) { if (!(root.parentElement && root.parentElement.closest(SKIP))) doText(root); return; }
  if (root.nodeType !== 1 || root.closest(SKIP)) return;
  doAttrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => (n.nodeType === 1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  let n;
  while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
}

// English text of an element even when the page is shown in Telugu / Urdu (used by the Guide)
export function origText(el) {
  if (!el) return '';
  let out = '';
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) { const s = TEXT.get(n); out += s && s.set === n.nodeValue ? s.orig : n.nodeValue; }
  return out.replace(/\s+/g, ' ').trim();
}

// Hook: keep the whole page in the chosen language
export function useTranslator(lang) {
  useEffect(() => {
    dict = DICTS[lang] || null;
    const html = document.documentElement;
    html.lang = lang || 'en';
    html.dir = lang === 'ur' ? 'rtl' : 'ltr';
    walk(document.body);
    // The initial walk restores English after a language change. New English content needs no translation.
    if (!dict) return undefined;
    let queue = new Set(); let raf = 0;
    const flush = () => { raf = 0; const q = queue; queue = new Set(); q.forEach(walk); };
    const mo = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'childList') m.addedNodes.forEach((x) => queue.add(x));
        else queue.add(m.target);
      }
      if (!raf) raf = requestAnimationFrame(flush);
    });
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [lang]);
}

// Screen text for an English string in the chosen language (null in English or when not in the dictionary).
// Used by the search dropdowns so typing in Telugu / Urdu finds options too.
export function trUI(text) {
  if (!dict || !text) return null;
  const t = tr(dict, String(text));
  return t ? t.trim() : null;
}
