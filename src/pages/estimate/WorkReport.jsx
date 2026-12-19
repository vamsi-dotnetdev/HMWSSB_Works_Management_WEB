import React, { useId, useState } from 'react';
import { Field } from '../../components/common.jsx';
import { Btn, H2, H3, P, Section, TextArea } from '../../components/ui/index.jsx';
import { save } from '../../lib/export.js';

const DATABASE = 'hmwssb-work-report';
const FILES = 'attachments';

// File contents live in IndexedDB. The estimate stores only the file list and IDs.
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
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onabort = () => reject(transaction.error);
      let request;

      try {
        request = operation(transaction.objectStore(FILES));
      } catch (error) {
        transaction.abort();
        reject(error);
      }
    });
  } finally {
    db.close();
  }
}

const fileSize = (bytes) => bytes < 1024
  ? bytes + ' B'
  : Math.round(bytes / 1024).toLocaleString('en-IN') + ' KB';

export default function WorkReport({ p, upd, ro }) {
  const pickerId = useId();
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const attachments = p.workReportAttachments || [];

  const addFiles = async (event) => {
    const files = Array.from(event.target.files);
    event.target.value = '';
    if (ro || uploading || !files.length) return;

    const batch = crypto.randomUUID();
    const records = files.map((file, index) => ({
      id: batch + '-' + index,
      name: file.name,
      size: file.size,
    }));

    setUploading(true);
    setMessage('');
    upd((estimate) => { estimate.workReportUpload = batch; });
    try {
      await withFiles('readwrite', (store) => {
        files.forEach((file, index) => store.put(file, records[index].id));
      });
      upd((estimate) => {
        if (estimate.workReportUpload !== batch) return;
        estimate.workReportAttachments = [...(estimate.workReportAttachments || []), ...records];
        delete estimate.workReportUpload;
      });
    } catch {
      upd((estimate) => {
        if (estimate.workReportUpload === batch) delete estimate.workReportUpload;
      });
      setMessage('Could not save the files in this browser. Check available browser storage and try again.');
    } finally {
      setUploading(false);
    }
  };

  const download = async (attachment) => {
    setMessage('');
    try {
      const file = await withFiles('readonly', (store) => store.get(attachment.id));
      if (!file) {
        setMessage('This file is only available in the browser where it was attached.');
        return;
      }
      if (!await save(file, attachment.name)) setMessage('Could not download ' + attachment.name + '.');
    } catch {
      setMessage('Could not read ' + attachment.name + ' from browser storage.');
    }
  };

  const remove = (id) => {
    if (ro) return;
    upd((estimate) => {
      estimate.workReportAttachments = (estimate.workReportAttachments || []).filter((file) => file.id !== id);
    });
  };

  return (
    <Section className="card">
      <H2>Work Report</H2>
      <P className="small">Describe the site conditions, scope and proposed work.</P>
      <Field label="Work report">
        <TextArea rows={7} value={p.workReport || ''} readOnly={ro}
          onChange={(event) => {
            const report = event.target.value;
            upd((estimate) => { estimate.workReport = report; });
          }} />
      </Field>

      <div style={{ marginTop: 16 }}>
        <H3>Work Report Attachments</H3>
        {!ro && <>
          <Btn component="label" className="btn p" disabled={uploading}>
            {uploading ? 'Saving files…' : 'Attach files'}
            <input id={pickerId} type="file" multiple hidden disabled={uploading}
              aria-label="Attach Work Report files" onChange={addFiles} />
          </Btn>
          <P className="small" style={{ marginTop: 8 }}>
            Select one or more files, such as PDFs, Word documents, spreadsheets or photos.
          </P>
        </>}

        {attachments.length ? (
          <ul style={{ padding: 0, listStyle: 'none' }}>
            {attachments.map((file) => (
              <li className="row" key={file.id} style={{ padding: '8px 0' }}>
                <span style={{ flex: '1 1 200px', overflowWrap: 'anywhere' }}>
                  {file.name} <small>({fileSize(file.size)})</small>
                </span>
                <Btn className="btn sm" aria-label={'Download ' + file.name}
                  onClick={() => download(file)}>Download</Btn>
                {!ro && <Btn className="btn sm" aria-label={'Remove ' + file.name}
                  onClick={() => remove(file.id)}>Remove</Btn>}
              </li>
            ))}
          </ul>
        ) : <P className="small">No files attached.</P>}
        {message && <P className="small" role="alert">{message}</P>}
      </div>
    </Section>
  );
}
