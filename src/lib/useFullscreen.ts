import { useCallback, useEffect, useState } from 'react';

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  mozFullScreenEnabled?: boolean;
  msFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
};

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
};

function getFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as FullscreenDocument;
  return (
    doc.fullscreenElement ||
    doc.webkitFullscreenElement ||
    doc.mozFullScreenElement ||
    doc.msFullscreenElement ||
    null
  );
}

function isNativeFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  const el = document.documentElement as FullscreenElement;
  const hasRequestFn = Boolean(
    el.requestFullscreen ||
      el.webkitRequestFullscreen ||
      el.mozRequestFullScreen ||
      el.msRequestFullscreen
  );
  if (!hasRequestFn) return false;
  if (doc.fullscreenEnabled === false) return false;
  if (doc.webkitFullscreenEnabled === false) return false;
  return true;
}

export function useFullscreen() {
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(() =>
    Boolean(getFullscreenElement())
  );
  const [isExpandedFallback, setIsExpandedFallback] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncNativeState = () => {
      const active = Boolean(getFullscreenElement());
      setIsNativeFullscreen(active);
      if (active) {
        setIsExpandedFallback(false);
      }
    };

    const events = [
      'fullscreenchange',
      'webkitfullscreenchange',
      'mozfullscreenchange',
      'MSFullscreenChange',
    ] as const;

    events.forEach((evt) => document.addEventListener(evt, syncNativeState));
    return () => {
      events.forEach((evt) => document.removeEventListener(evt, syncNativeState));
    };
  }, []);

  const enterFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;

    if (getFullscreenElement()) {
      setIsNativeFullscreen(true);
      setIsExpandedFallback(false);
      return;
    }

    if (isNativeFullscreenSupported()) {
      const el = document.documentElement as FullscreenElement;
      try {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        } else if (el.mozRequestFullScreen) {
          await el.mozRequestFullScreen();
        } else if (el.msRequestFullscreen) {
          await el.msRequestFullscreen();
        }
        // Double-check in case Safari/iframe silently ignores without throwing
        window.setTimeout(() => {
          if (!getFullscreenElement()) {
            setIsExpandedFallback(true);
          }
        }, 120);
        return;
      } catch {
        // Browser or iframe blocked native fullscreen; use expanded viewport fallback seamlessly
      }
    }

    setIsExpandedFallback(true);
  }, []);

  const exitFullscreen = useCallback(async () => {
    setIsExpandedFallback(false);
    if (typeof document === 'undefined') return;
    if (!getFullscreenElement()) {
      setIsNativeFullscreen(false);
      return;
    }
    const doc = document as FullscreenDocument;
    try {
      if (doc.exitFullscreen) {
        await doc.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      } else if (doc.mozCancelFullScreen) {
        await doc.mozCancelFullScreen();
      } else if (doc.msExitFullscreen) {
        await doc.msExitFullscreen();
      }
    } catch {
      // Ignore exit errors
    } finally {
      setIsNativeFullscreen(Boolean(getFullscreenElement()));
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (isNativeFullscreen || isExpandedFallback || getFullscreenElement()) {
      await exitFullscreen();
    } else {
      await enterFullscreen();
    }
  }, [isNativeFullscreen, isExpandedFallback, enterFullscreen, exitFullscreen]);

  return {
    isFullscreen: isNativeFullscreen || isExpandedFallback,
    isNativeFullscreen,
    isExpandedFallback,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
    setIsExpandedFallback,
  };
}
