'use client';

import { useState } from 'react';

const command = 'git clone https://github.com/listengeet/geet.git';

export default function CopyCommandButton() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button aria-live="polite" onClick={copy} type="button">
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}
