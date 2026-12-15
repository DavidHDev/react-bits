import { useEffect, useRef, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { copyText } from '../../utils/aiExport';

export default function CopyAction({ text, label, className, children, size = 14 }) {
  const [feedback, setFeedback] = useState('');
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    const success = await copyText(text);
    clearTimeout(timer.current);
    setFeedback(success ? 'Copied' : 'Copy failed');
    timer.current = setTimeout(() => setFeedback(''), 1600);
  };
  const Icon = !feedback ? Copy : feedback === 'Copied' ? Check : X;
  return (
    <button type="button" className={className} onClick={copy} aria-label={feedback || label} aria-live="polite">
      {children}
      <Icon aria-hidden="true" size={size} strokeWidth={1.75} />
    </button>
  );
}
