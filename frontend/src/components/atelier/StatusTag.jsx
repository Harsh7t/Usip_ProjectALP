import React from 'react';
import { getStatusTone } from '../../utils/aparStatus.js';

const TONES = {
  neutral: { text: 'text-ink/75', mark: 'bg-ink/45' },
  info: { text: 'text-status-info', mark: 'bg-status-info' },
  good: { text: 'text-status-good', mark: 'bg-status-good' },
  warn: { text: 'text-status-warn', mark: 'bg-status-warn' },
  bad: { text: 'text-status-bad', mark: 'bg-status-bad' },
};

// A square marker and the status in words. The words carry the meaning; the
// colour only makes a long list quicker to scan.
export default function StatusTag({ status, className = '' }) {
  const tone = TONES[getStatusTone(status)];
  return (
    <span className={`inline-flex items-baseline gap-2 font-medium ${tone.text} ${className}`}>
      <span aria-hidden="true" className={`h-[0.6em] w-[0.6em] shrink-0 ${tone.mark}`} />
      {status}
    </span>
  );
}
