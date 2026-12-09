let protectionInitialized = false;

export function disableReactDevToolsHook(): void {
  if (typeof window === 'undefined') return;
  try {
    const win = window as unknown as Record<string, unknown>;
    const existing = win.__REACT_DEVTOOLS_GLOBAL_HOOK__;
    if (existing && typeof existing === 'object') {
      const hook = existing as Record<string, unknown>;
      for (const key of Object.keys(hook)) {
        try {
          if (typeof hook[key] === 'function') {
            hook[key] = () => {};
          } else if (key === 'renderers' && hook[key] instanceof Map) {
            (hook[key] as Map<unknown, unknown>).clear();
          }
        } catch {
          // Ignore readonly hook fields
        }
      }
    } else {
      Object.defineProperty(win, '__REACT_DEVTOOLS_GLOBAL_HOOK__', {
        configurable: false,
        enumerable: false,
        get() {
          return {
            isDisabled: true,
            supportsFiber: true,
            inject: () => {},
            onCommitFiberRoot: () => {},
            onCommitFiberUnmount: () => {},
          };
        },
        set() {},
      });
    }
  } catch {
    // Ignore if browser locks global property
  }
}

export function initAppProtection(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (protectionInitialized) return;
  protectionInitialized = true;

  disableReactDevToolsHook();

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

  // Prevent live DOM editing via designMode or contentEditable tampering
  try {
    if (document.designMode && document.designMode !== 'off') {
      document.designMode = 'off';
    }
  } catch {
    // Ignore
  }

  if (typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'contenteditable') {
          const el = m.target as HTMLElement | null;
          if (el && !['INPUT', 'TEXTAREA'].includes(el.tagName)) {
            el.removeAttribute('contenteditable');
          }
        }
      }
      try {
        if (document.designMode && document.designMode.toLowerCase() !== 'off') {
          document.designMode = 'off';
        }
      } catch {
        // Ignore
      }
    });

    const attachObserver = () => {
      if (document.documentElement) {
        observer.observe(document.documentElement, {
          attributes: true,
          subtree: true,
          attributeFilter: ['contenteditable'],
        });
      }
    };

    if (document.documentElement) {
      attachObserver();
    } else {
      window.addEventListener('DOMContentLoaded', attachObserver, { once: true });
    }
  }
}
