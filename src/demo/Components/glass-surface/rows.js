import { useEffect, useRef, useState } from 'react';

const HOLD = 110;
const SLOP = 10;

export const useRows = ({ groupRef, spotAt, open, onOpen, onClose, onChoose }) => {
  const [active, setActive] = useState(-1);
  const press = useRef(null);
  const timers = useRef({});

  const later = (name, run, wait) => {
    clearTimeout(timers.current[name]);
    timers.current[name] = setTimeout(run, wait);
  };

  const findSpot = ({ clientX, clientY }) => {
    const node = groupRef.current;
    const box = node.getBoundingClientRect();
    const scale = box.width / node.offsetWidth;
    return spotAt((clientX - box.left) / scale, (clientY - box.top) / scale);
  };

  const actions = useRef({});
  actions.current = { findSpot, open, onOpen, onClose, onChoose };

  useEffect(() => {
    const pending = timers.current;
    const ends = new AbortController();
    const on = (name, run, options) => window.addEventListener(name, run, { signal: ends.signal, ...options });
    on(
      'pointerdown',
      ({ target }) => {
        if (actions.current.open && !groupRef.current.contains(target)) actions.current.onClose();
      },
      { capture: true }
    );
    on('pointermove', event => {
      const { current: held } = press;
      if (!actions.current.open) return;
      if (!held || held.id !== event.pointerId) {
        if (event.pointerType === 'mouse' && !held) setActive(actions.current.findSpot(event));
        return;
      }
      if (Math.hypot(event.clientX - held.x, event.clientY - held.y) > SLOP) held.moved = true;
      if (held.moved) setActive(actions.current.findSpot(event));
    });
    on('pointerup', event => {
      const { current: held } = press;
      if (held?.id !== event.pointerId) return;
      press.current = null;
      if (!actions.current.open) return;
      const next = actions.current.findSpot(event);
      if (held.row || held.moved) {
        if (next >= 0) actions.current.onChoose(next);
        else if (held.moved) setActive(-1);
      }
    });
    on('pointercancel', event => {
      if (press.current?.id !== event.pointerId) return;
      press.current = null;
      clearTimeout(pending.open);
      setActive(-1);
    });
    return () => {
      ends.abort();
      Object.values(pending).forEach(clearTimeout);
    };
  }, [groupRef]);

  const grab = (event, row) => {
    press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, row };
  };

  const onTrigger = event => {
    if (event.button || open) return;
    grab(event, false);
    later('open', () => actions.current.onOpen(), HOLD);
  };

  const onRow = event => {
    if (event.button || !open) return;
    grab(event, true);
    const spot = findSpot(event);
    later('light', () => press.current?.row && !press.current.moved && setActive(spot), 120);
  };

  const drop = () => {
    press.current = null;
    setActive(-1);
  };

  return { active, setActive, onTrigger, onRow, drop };
};
