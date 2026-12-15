// The shared Google tag runs on the free site. Never generate an ID if analytics is unavailable.
export function initActivityReporting() {
  if (
    location.origin !== 'https://reactbits.dev' ||
    window.top !== window ||
    navigator.doNotTrack === '1' ||
    navigator.globalPrivacyControl
  )
    return;

  window.gtag?.('get', 'G-1GF5NXTV27', 'client_id', clientId => {
    if (!clientId) return;
    let nextReport = 0;
    const report = () => {
      if (document.hidden || Date.now() < nextReport) return;
      nextReport = Date.now() + 60_000;
      // Only a visible visit or interaction counts. Polling the total never extends activity.
      fetch('/api/active-users', {
        method: 'POST',
        mode: 'same-origin',
        referrerPolicy: 'origin',
        keepalive: true
      }).catch(() => {});
    };

    report();
    document.addEventListener('visibilitychange', report);
    for (const event of ['pointerdown', 'keydown', 'wheel', 'touchmove']) {
      document.addEventListener(event, report, { capture: true, passive: true });
    }
  });
}
