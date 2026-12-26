import { useEffect, useId, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowDown01Icon, Tick02Icon } from '@hugeicons/core-free-icons';
import { useDismiss } from './pop';

const Presets = ({ options, value, onChange }) => {
  const id = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const chosen = options.findIndex(option => option.value === value);

  const close = keyed => {
    setOpen(false);
    if (keyed) triggerRef.current.focus({ preventScroll: true });
  };

  useDismiss(rootRef, open, close, 'body');

  const reveal = next => {
    const list = listRef.current;
    const row = list.children[next];
    const top = row.offsetTop - list.clientTop;
    if (top < list.scrollTop) list.scrollTop = top - 4;
    else if (top + row.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = top + row.offsetHeight + 4 - list.clientHeight;
  };

  useEffect(() => {
    if (!open) return;
    listRef.current.focus({ preventScroll: true });
    reveal(chosen);
  }, [open, chosen]);

  const toggle = () => {
    setActive(chosen);
    setOpen(!open);
  };

  const choose = next => {
    close(true);
    if (next !== chosen) onChange(options[next].value);
  };

  const onKeyDown = event => {
    const { key } = event;
    const last = options.length - 1;
    const found =
      key.length === 1 && key !== ' '
        ? options.findIndex((_, i) =>
            options[(active + 1 + i) % options.length].label.toLowerCase().startsWith(key.toLowerCase())
          )
        : -1;
    const next = {
      ArrowDown: active + 1,
      ArrowUp: active - 1,
      Home: 0,
      End: last
    }[key];
    if (key === 'Tab') return close();
    if (key === 'Enter' || key === ' ') choose(active);
    else if (next !== undefined || found >= 0) {
      const spot = next !== undefined ? Math.min(Math.max(next, 0), last) : (active + 1 + found) % options.length;
      setActive(spot);
      reveal(spot);
    } else return undefined;
    return event.preventDefault();
  };

  return (
    <div ref={rootRef} className="glass-presets">
      <button
        ref={triggerRef}
        type="button"
        className="glass-presets__trigger"
        aria-label={`Preset, ${options[chosen].label}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={toggle}
        onKeyDown={event => {
          if (open || !/^Arrow(Down|Up)$/.test(event.key)) return;
          event.preventDefault();
          toggle();
        }}
      >
        {options[chosen].label}
        <HugeiconsIcon icon={ArrowDown01Icon} size={14} strokeWidth={2} aria-hidden="true" />
      </button>
      {open && (
        <ul
          ref={listRef}
          id={id}
          className="glass-presets__list"
          role="listbox"
          aria-label="Preset"
          aria-activedescendant={`${id}-${active}`}
          tabIndex={-1}
          onKeyDown={onKeyDown}
        >
          {options.map((option, i) => (
            <li
              key={option.value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === chosen}
              data-active={i === active || undefined}
              onPointerMove={() => setActive(i)}
              onClick={() => choose(i)}
            >
              {option.label}
              {i === chosen && <HugeiconsIcon icon={Tick02Icon} size={14} strokeWidth={2} aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Presets;
