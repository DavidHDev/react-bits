import { useCallback, useEffect, useRef, useState } from 'react';
import { Menu, Portal } from '@chakra-ui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, Copy01Icon, Tick02Icon } from '@hugeicons/core-free-icons';
import { AIMenuItem } from '../components/common/CopyForAIMenu';
import FluidMenuContent from '../components/common/FluidMenuContent';
import { SiOpenai, SiClaude } from 'react-icons/si';
import { toast } from 'sonner';
import { sectionToMarkdown, copyText, openInAI } from '../utils/aiExport';

const RESET_MS = 2000;

const AI_ITEMS = [
  { key: 'chatgpt', label: 'Open in ChatGPT', icon: SiOpenai },
  { key: 'claude', label: 'Open in Claude', icon: SiClaude }
];

const CopyPageButton = () => {
  const rootRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef(null);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  const getMarkdown = useCallback(() => {
    const section = rootRef.current?.closest('.docs-section');
    return sectionToMarkdown(section);
  }, []);

  const handleCopy = useCallback(async () => {
    const md = getMarkdown();
    if (!md) return;

    if (await copyText(md)) {
      setCopied(true);
      toast.success('Page copied as Markdown');
      clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setCopied(false), RESET_MS);
    } else {
      toast.error('Could not copy to clipboard');
    }
  }, [getMarkdown]);

  const handleOpen = useCallback(
    providerKey => {
      const md = getMarkdown();
      if (!md) return;
      openInAI(providerKey, `Read the React Bits documentation below, then help me apply it.\n\n${md}`);
    },
    [getMarkdown]
  );

  return (
    <div className="docs-page-actions docs-track" ref={rootRef}>
      <button
        type="button"
        className="docs-page-action docs-page-action-primary"
        onClick={handleCopy}
        aria-label="Copy this page as Markdown"
      >
        <span aria-hidden={copied}>
          <HugeiconsIcon icon={Copy01Icon} size={15} strokeWidth={1.7} aria-hidden="true" />
          <span>Copy as Markdown</span>
        </span>
        {copied && (
          <span>
            <HugeiconsIcon icon={Tick02Icon} size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>Copied</span>
          </span>
        )}
      </button>

      <Menu.Root positioning={{ placement: 'bottom-end', gutter: 11, shift: -3 }}>
        <Menu.Trigger asChild>
          <button type="button" className="docs-page-action docs-page-action-more" aria-label="More AI actions">
            <HugeiconsIcon icon={ArrowDown01Icon} size={14} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </Menu.Trigger>
        <Portal>
          <Menu.Positioner>
            <FluidMenuContent className="docs-choice-menu" minW="192px" zIndex={1500}>
              {AI_ITEMS.map(item => (
                <AIMenuItem key={item.key} item={{ ...item, run: () => handleOpen(item.key) }} external />
              ))}
            </FluidMenuContent>
          </Menu.Positioner>
        </Portal>
      </Menu.Root>
    </div>
  );
};

export default CopyPageButton;
