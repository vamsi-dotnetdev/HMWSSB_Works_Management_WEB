import React, { useState } from 'react';
import { useStore } from '../../state/store.jsx';
import { now } from '../../lib/format.js';
import { Block, Btn, H3, P } from '../../components/ui/index.jsx';

const DATABASE = 'hmwssb-visibility-certificate';
const FILES = 'files';
const MAX_MB = 10;

// The file is kept in the browser (IndexedDB) until the API is ready.
// The proposal keeps only the file name, size, date and officer.
async function withFiles(mode, operation) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(FILES);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(FILES, mode);
      const request = operation(transaction.objectStore(FILES));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

const sizeText = (bytes) => (bytes < 1048576 ? Math.max(1, Math.round(bytes / 1024)) + ' KB' : (bytes / 1048576).toFixed(1) + ' MB');

export default function VisibilityCertificate({ p, ro }) {
  const { S, update, toast } = useStore();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const cert = p.visibilityCertificate;

  const upload = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file || ro || busy) return;
    if (!/\.(pdf|jpe?g|png)$/i.test(file.name) || !/^(application\/pdf|image\/(jpeg|png))$/.test(file.type)) { setErr('Choose a PDF, JPG or PNG file'); return; }
    if (!file.size) { setErr('This file is empty. Choose another file'); return; }
    if (file.size > MAX_MB * 1048576) { setErr('The file must be ' + MAX_MB + ' MB or smaller'); return; }
    setErr(''); setBusy(true);
    try {
      await withFiles('readwrite', (store) => store.put(file, p.id));
      update((s) => {
        const x = s.proposals.find((y) => y.id === p.id);
        if (!x || x.step !== 5 || x.rejected || s.role !== 'CDC') return;
        x.visibilityCertificate = { file: file.name, size: sizeText(file.size), uploadedOn: now(), uploadedBy: (S.session && S.session.user) || S.role };
      });
      toast('Visibility Certificate uploaded');
    } catch {
      setErr('The file could not be saved in this browser. Try again');
    } finally {
      setBusy(false);
    }
  };

  const view = async () => {
    setErr('');
    try {
      const file = await withFiles('readonly', (store) => store.get(p.id));
      if (!file) { setErr('This file can be opened only in the browser where it was uploaded'); return; }
      const url = URL.createObjectURL(file);
      window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      setErr('The file could not be opened');
    }
  };

  return (
    <Block className="card" style={{ marginTop: 12 }}>
      <H3 style={{ marginTop: 0 }}>Visibility Certificate{ro ? '' : ' *'}</H3>
      {cert ? (
        <P style={{ overflowWrap: 'anywhere' }}>
          ✔ <b>{cert.file}</b> ({cert.size})<br />
          <span className="small">Uploaded by {cert.uploadedBy} on {cert.uploadedOn}</span>
        </P>
      ) : <P className="small">Upload the certificate before giving the feasibility clearance. PDF, JPG or PNG, up to {MAX_MB} MB.</P>}
      <Block className="row">
        {!ro && (
          <Btn component="label" className={'btn' + (cert ? '' : ' p')} disabled={busy}>
            {busy ? 'Uploading…' : cert ? 'Replace certificate' : 'Upload Visibility Certificate'}
            <input type="file" hidden accept=".pdf,.jpg,.jpeg,.png" aria-label="Upload Visibility Certificate" onChange={upload} />
          </Btn>
        )}
        {cert && <Btn type="button" className="btn" data-act="viewCert" onClick={view}>View certificate</Btn>}
      </Block>
      {err && <Block className="note bad" style={{ marginTop: 8 }} role="alert">{err}</Block>}
    </Block>
  );
}