let protectionInitialized = false;

export function initAppProtection(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (protectionInitialized) return;
  protectionInitialized = true;

  // Silence console output in production so Console tab reveals zero internal data/logs
  const isProd = Boolean((import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD);
  if (isProd && typeof console !== 'undefined') {
    const noop = () => {};
    const methods = [
      'log',
      'info',
      'debug',
      'warn',
      'error',
      'table',
      'dir',
      'dirxml',
      'trace',
      'group',
      'groupCollapsed',
      'groupEnd',
    ] as const;
    methods.forEach((method) => {
      try {
        (console as unknown as Record<string, unknown>)[method] = noop;
      } catch {
        // Ignore frozen console methods
      }
    });
  }

  // Block right-click ("Inspect", "View Source", "Save As") everywhere
  const blockContextMenu = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    return false;
  };
  window.addEventListener('contextmenu', blockContextMenu, { capture: true });
  document.addEventListener('contextmenu', blockContextMenu, { capture: true });

  // Block DevTools, Element Inspector, Console, Network, View Source & Save shortcuts
  const blockInspectShortcuts = (e: KeyboardEvent) => {
    const key = (e.key || '').toLowerCase();
    const ctrlOrCmd = e.ctrlKey || e.metaKey;
    const shiftOrAlt = e.shiftKey || e.altKey;

    const isF12 = e.key === 'F12' || e.keyCode === 123;
    const isDevToolsCombo =
      ctrlOrCmd &&
      shiftOrAlt &&
      ['i', 'j', 'c', 'k', 'e', 'm', 's'].includes(key);
    const isViewSourceOrSave = ctrlOrCmd && ['u', 's'].includes(key);

    if (isF12 || isDevToolsCombo || isViewSourceOrSave) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }
  };
  window.addEventListener('keydown', blockInspectShortcuts, { capture: true });
  document.addEventListener('keydown', blockInspectShortcuts, { capture: true });

  // Prevent dragging UI/media assets out of the DOM
  document.addEventListener(
    'dragstart',
    (e) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return;
      e.preventDefault();
    },
    { capture: true }
  );

  // Prevent live page designMode editing without mutating React DevTools globals or attaching heavy DOM observers
  const enforceReadOnlyDesignMode = () => {
    try {
      if (document.designMode && document.designMode.toLowerCase() !== 'off') {
        document.designMode = 'off';
      }
    } catch {
      // Ignore
    }
  };
  enforceReadOnlyDesignMode();
  window.addEventListener('focus', enforceReadOnlyDesignMode);
}
