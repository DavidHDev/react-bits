'use client';
import { useState, useRef, useId, useEffect, type CSSProperties } from 'react';
import { motion, AnimatePresence, LayoutGroup, useReducedMotion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  AtIcon,
  ArrowDown01Icon,
  Cancel01Icon,
  File02Icon,
  BotIcon,
  ArrowTurnBackwardIcon
} from '@hugeicons/core-free-icons';
import './MentionDeck.css';

export interface Mention {
  id: string;
  name: string;
  type: 'person' | 'agent' | 'document';
  color?: string;
}
export interface MentionDeckProps {
  items?: Mention[];
  value?: string[];
  defaultValue?: string[];
  onChange?: (ids: string[], items: Mention[]) => void;
  onQueryChange?: (query: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  maxItems?: number;
  side?: 'top' | 'bottom';
  showType?: boolean;
  background?: string;
  color?: string;
  accent?: string;
  width?: number;
  radius?: number;
  duration?: number;
  disabled?: boolean;
  className?: string;
}
const sample: Mention[] = [
  { id: 'mira', name: 'Mira Chen', type: 'person', color: '#f9ba8e' },
  { id: 'agent', name: 'Research agent', type: 'agent' },
  { id: 'brief', name: 'Design brief', type: 'document', color: '#91bfff' },
  { id: 'theo', name: 'Theo Park', type: 'person', color: '#92e0c8' },
  { id: 'notes', name: 'Release notes', type: 'document', color: '#91bfff' }
];
const kinds = { person: 'Person', agent: 'Agent', document: 'Document' };

export default function MentionDeck({
  items = sample,
  value,
  defaultValue = [],
  onChange,
  onQueryChange,
  placeholder = 'Add context',
  ariaLabel = 'Mention people, agents or documents',
  maxItems = 5,
  side = 'top',
  showType = true,
  background = '#19191b',
  color = '#fafafa',
  accent = '#bea4ff',
  width = 354,
  radius = 18,
  duration = 210,
  disabled = false,
  className = ''
}: MentionDeckProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState(defaultValue);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState('');
  const selected = value ?? selection;
  const full = selected.length >= maxItems;
  const open = expanded && !disabled && !full;
  const reduce = useReducedMotion();
  const speed = reduce ? 0 : duration / 1000;
  const find = (ids: string[]) =>
    ids.map(key => items.find(row => row.id === key)).filter((row): row is Mention => !!row);
  const term = query.trim().replace(/^@/, '').toLowerCase();
  const matches = items.filter(
    item => !selected.includes(item.id) && (item.name + ' ' + item.type).toLowerCase().includes(term)
  );
  const active = Math.min(index, Math.max(0, matches.length - 1));
  const optionId = (i: number) => `${id}-option-${i}`;
  useEffect(() => {
    if (!open) return;
    const panel = list.current,
      row = panel?.children[active] as HTMLElement | undefined;
    if (!panel || !row) return;
    if (row.offsetTop < panel.scrollTop) panel.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > panel.scrollTop + panel.clientHeight)
      panel.scrollTop = row.offsetTop + row.offsetHeight - panel.clientHeight;
  }, [open, active, term]);
  useEffect(() => {
    if (disabled) setExpanded(false);
  }, [disabled]);
  const edit = (text: string) => {
    setQuery(text);
    setIndex(0);
    setFeedback('');
    onQueryChange?.(text.replace(/^@/, ''));
  };
  const update = (item: Mention, remove = false) => {
    if (disabled || (!remove && (full || selected.includes(item.id)))) return;
    const next = remove ? selected.filter(key => item.id !== key) : [...selected, item.id];
    setSelection(next);
    onChange?.(next, find(next));
    edit('');
    setFeedback(`${item.name} ${remove ? 'removed' : 'added'}`);
    input.current?.focus({ preventScroll: true });
    setExpanded(false);
  };
  const badge = (item: Mention, compact: boolean) => (
    <motion.span
      className="mention-deck__badge"
      layoutId={reduce ? undefined : 'mention-' + item.id}
      transition={{ duration: speed, ease: [0.22, 1, 0.36, 1] }}
      aria-hidden="true"
      style={
        {
          width: compact ? 24 : 30,
          height: compact ? 24 : 30,
          borderRadius: item.type === 'person' ? 99 : compact ? 7 : 9,
          '--md-tint': item.color || accent
        } as CSSProperties
      }
    >
      {item.type === 'person' ? (
        item.name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map(s => s[0])
          .join('')
          .toUpperCase()
      ) : (
        <HugeiconsIcon icon={item.type === 'agent' ? BotIcon : File02Icon} size={compact ? 15 : 18} strokeWidth={1.9} />
      )}
    </motion.span>
  );
  return (
    <LayoutGroup id={id}>
      <div
        className={`mention-deck${className ? ` ${className}` : ''}`}
        data-disabled={disabled}
        onBlur={e => {
          if (!e.currentTarget.contains(e.relatedTarget)) setExpanded(false);
        }}
        style={{ width, color, '--md-bg': background, '--md-radius': `${radius}px` } as CSSProperties}
      >
        <div
          className="mention-deck__field"
          onClick={e => {
            if (!(e.target as Element).closest('button')) {
              input.current?.focus();
              setExpanded(true);
            }
          }}
        >
          {find(selected).map(item => (
            <motion.button
              type="button"
              className="mention-deck__chip"
              key={item.id}
              disabled={disabled}
              aria-label={`Remove ${item.name}`}
              onClick={() => update(item, true)}
              layout={reduce ? false : 'position'}
              initial={false}
              whileTap={reduce ? undefined : { scale: 0.96 }}
              transition={{ duration: speed }}
            >
              {badge(item, true)}
              <motion.span
                className="mention-deck__name"
                initial={reduce ? false : { opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: speed }}
              >
                {item.name}
              </motion.span>
              <HugeiconsIcon icon={Cancel01Icon} size={13} strokeWidth={2} aria-hidden="true" />
            </motion.button>
          ))}
          <div className="mention-deck__query">
            {!query && !full && (
              <span className="mention-deck__at" aria-hidden="true">
                <HugeiconsIcon icon={AtIcon} size={17} strokeWidth={1.85} />
              </span>
            )}
            <input
              ref={input}
              className="mention-deck__input"
              role="combobox"
              aria-label={ariaLabel}
              disabled={disabled}
              readOnly={full}
              aria-expanded={open}
              aria-controls={open ? id : undefined}
              aria-activedescendant={open && matches.length ? optionId(active) : undefined}
              aria-autocomplete="list"
              autoComplete="off"
              placeholder={full ? 'Limit reached' : placeholder}
              value={query}
              onChange={e => {
                edit(e.target.value);
                setExpanded(true);
              }}
              onKeyDown={e => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Escape' && open) {
                  e.preventDefault();
                  e.stopPropagation();
                  setExpanded(false);
                  return;
                }
                if (e.key === 'Backspace' && !query && selected.length) {
                  const prior = find(selected).at(-1);
                  if (prior) {
                    e.preventDefault();
                    update(prior, true);
                  }
                  return;
                }
                if (full) return;
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  setExpanded(true);
                  const n = matches.length;
                  if (n)
                    setIndex(
                      open ? (active + n + (e.key === 'ArrowDown' ? 1 : -1)) % n : e.key === 'ArrowDown' ? 0 : n - 1
                    );
                }
                if (e.key === 'Enter' && open) {
                  e.preventDefault();
                  if (matches[active]) update(matches[active]);
                }
              }}
            />
            {!full && (
              <button
                type="button"
                className="mention-deck__toggle"
                disabled={disabled}
                aria-label={open ? 'Close suggestions' : 'Show suggestions'}
                aria-expanded={open}
                onClick={() => {
                  input.current?.focus();
                  setExpanded(!open);
                }}
              >
                <motion.span
                  className="mention-deck__icon"
                  animate={{ rotate: open ? 180 : 0 }}
                  transition={{ duration: speed }}
                >
                  <HugeiconsIcon icon={ArrowDown01Icon} size={17} strokeWidth={2} />
                </motion.span>
              </button>
            )}
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div
              ref={list}
              id={id}
              role="listbox"
              aria-label="Available mentions"
              className="mention-deck__menu"
              style={{
                [side === 'top' ? 'bottom' : 'top']: 'calc(100% + 7px)',
                transformOrigin: side === 'top' ? 'bottom' : 'top'
              }}
              initial={reduce ? false : { opacity: 0, y: side === 'top' ? 6 : -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: side === 'top' ? 3 : -3, scale: 0.99 }}
              transition={{ duration: speed * 0.75, ease: [0.22, 1, 0.36, 1] }}
              onMouseDown={e => e.preventDefault()}
            >
              {matches.map((item, i) => (
                <div
                  key={item.id}
                  role="option"
                  aria-selected={active === i}
                  id={optionId(i)}
                  className="mention-deck__option"
                  onPointerMove={e => {
                    if (e.pointerType === 'mouse') setIndex(i);
                  }}
                  onClick={() => update(item)}
                >
                  {i === active && (
                    <motion.span
                      aria-hidden="true"
                      className="mention-deck__highlight"
                      layoutId={reduce ? undefined : 'selection'}
                      transition={{ type: 'spring', stiffness: 630, damping: 43 }}
                    />
                  )}
                  {badge(item, false)}
                  <span className="mention-deck__option-name">{item.name}</span>
                  {showType && <span className="mention-deck__type">{kinds[item.type]}</span>}
                  {i === active && (
                    <HugeiconsIcon icon={ArrowTurnBackwardIcon} size={15} strokeWidth={1.8} aria-hidden="true" />
                  )}
                </div>
              ))}
              {!matches.length && <div className="mention-deck__empty">No matches</div>}
            </motion.div>
          )}
        </AnimatePresence>
        <span className="mention-deck__sr" role="status">
          {feedback || (open ? `${matches.length} suggestions` : '')}
        </span>
      </div>
    </LayoutGroup>
  );
}
