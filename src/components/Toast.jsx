import React from 'react';

// One word where one word will do. The sticker thumbnail says *what* was copied.
const LABEL = {
  'copied-svg': 'Copied',
  copied: 'Copied',
  'xmas-copied': 'Copied',
  pack: 'Pack downloaded',
  downloaded: 'Saved',
  'gif-link': 'GIF link copied',
  'gif-shared': 'Sent',
  'gif-saved': 'GIF saved',
  'gifs-zip': 'GIFs downloaded',
};

export default function Toast({ toast }) {
  const visible = Boolean(toast?.visible);
  return (
    <div className="toast-region" role="status" aria-live="polite">
      <div className="toast" data-visible={visible} aria-hidden={!visible}>
        {toast?.sticker && (
          <>
            <img key={toast.id} className="toast-img" src={toast.sticker.url} alt="" />
            <span className="toast-label">{LABEL[toast.status] || 'Copied'}</span>
          </>
        )}
      </div>
    </div>
  );
}
