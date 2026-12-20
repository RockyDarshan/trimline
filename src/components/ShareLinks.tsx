'use client';

import { useState } from 'react';
import { shareLinks } from '@/lib/share';

export function ShareLinks({ reportUrl, text }: { reportUrl: string; text: string }) {
  const [copied, setCopied] = useState<'idle' | 'yes' | 'no'>('idle');
  const links = shareLinks(reportUrl, text);
  const pill = 'inline-flex min-h-11 items-center rounded-lg border border-slate-400 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50';

  async function copy() {
    try {
      await navigator.clipboard.writeText(reportUrl);
      setCopied('yes');
    } catch {
      setCopied('no');
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Share this report">
      <button type="button" onClick={copy} className={pill}>Copy link</button>
      <a href={links.x} target="_blank" rel="noopener noreferrer" className={pill}>Share on X</a>
      <a href={links.linkedin} target="_blank" rel="noopener noreferrer" className={pill}>Share on LinkedIn</a>
      <span aria-live="polite" className="text-sm text-slate-700">
        {copied === 'yes' ? 'Link copied.' : copied === 'no' ? 'Could not copy. Select the address bar instead.' : ''}
      </span>
    </div>
  );
}
