import { useEffect } from 'react';

const linkFor = node => (node instanceof Element ? node.closest('a[href]') : null);

export default function usePrefetchOnIntent(rules) {
  useEffect(() => {
    const done = new Set();
    let pending;
    const cancel = () => window.clearTimeout(pending);

    const prefetch = anchor => {
      if (!anchor?.isConnected || navigator.connection?.saveData) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      const rule = rules.find(item => item.test(url.pathname));
      if (!rule || done.has(rule)) return;
      done.add(rule);
      rule.load().catch(() => done.delete(rule));
    };

    const hover = event => {
      if (event.pointerType === 'touch') return;
      const anchor = linkFor(event.target);
      if (!anchor || anchor.contains(event.relatedTarget)) return;
      cancel();
      pending = window.setTimeout(() => prefetch(anchor), 120);
    };

    const leave = event => {
      const anchor = linkFor(event.target);
      if (anchor && !anchor.contains(event.relatedTarget)) cancel();
    };

    const activate = event => {
      cancel();
      prefetch(linkFor(event.target));
    };

    const controller = new AbortController();
    const options = { capture: true, passive: true, signal: controller.signal };
    document.addEventListener('pointerover', hover, options);
    document.addEventListener('pointerout', leave, options);
    document.addEventListener('scroll', cancel, options);
    document.addEventListener('focusin', activate, options);
    document.addEventListener('pointerdown', activate, options);
    return () => {
      cancel();
      controller.abort();
    };
  }, [rules]);
}
