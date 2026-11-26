import { useEffect } from 'react';

function loadScriptBatch(sources) {
  if (!sources || !sources.length) return Promise.resolve();
  const registry = (window.__rockstarPageScriptLoads ??= new Map());

  return Promise.all(
    sources.map((source) => {
      const scriptUrl = new URL(source, window.location.href);
      // A cache-busting query can change during Fast Refresh. Avoid executing
      // the same classic script twice in one document: its top-level lexical
      // declarations and event handlers are shared for the lifetime of page.
      const scriptKey = scriptUrl.origin + scriptUrl.pathname;
      if (registry.has(scriptKey)) return registry.get(scriptKey);

      const alreadyAdded = Array.from(document.scripts).some((existing) => {
        if (!existing.src) return false;
        const existingUrl = new URL(existing.src, window.location.href);
        return existingUrl.origin + existingUrl.pathname === scriptKey;
      });
      if (alreadyAdded) {
        const loaded = Promise.resolve();
        registry.set(scriptKey, loaded);
        return loaded;
      }

      const scriptLoad = new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = scriptUrl.href;
        // Download together, but keep execution order for scripts with shared globals.
        script.async = false;
        script.addEventListener('load', resolve, { once: true });
        script.addEventListener('error', resolve, { once: true });
        document.body.appendChild(script);
      });
      registry.set(scriptKey, scriptLoad);
      return scriptLoad;
    }),
  );
}

export default function PageScripts({ sources, deferredSources = [] }) {
  useEffect(() => {
    loadScriptBatch(sources);

    if (!deferredSources || !deferredSources.length) return undefined;

    let triggered = false;
    let fallbackTimer = null;
    const triggerDeferred = () => {
      if (triggered) return;
      triggered = true;
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      window.removeEventListener('pointerdown', triggerDeferred);
      window.removeEventListener('touchstart', triggerDeferred);
      window.removeEventListener('keydown', triggerDeferred);
      loadScriptBatch(deferredSources);
    };

    window.addEventListener('pointerdown', triggerDeferred, { passive: true, once: true });
    window.addEventListener('touchstart', triggerDeferred, { passive: true, once: true });
    window.addEventListener('keydown', triggerDeferred, { passive: true, once: true });
    fallbackTimer = setTimeout(() => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(triggerDeferred, { timeout: 2000 });
      } else {
        triggerDeferred();
      }
    }, 5000);

    return () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      window.removeEventListener('pointerdown', triggerDeferred);
      window.removeEventListener('touchstart', triggerDeferred);
      window.removeEventListener('keydown', triggerDeferred);
    };
  }, [sources, deferredSources]);

  return null;
}
