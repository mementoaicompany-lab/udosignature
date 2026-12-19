// Small enhancements shared by the island sites. No network requests or persistence.
(() => {
  'use strict';
  // Register only where the browser exposes WebMCP. A restored page keeps its registry.
  const registry = document.modelContext || navigator.modelContext;
  const life = new AbortController();
  window.addEventListener('pagehide', event => { if (!event.persisted) life.abort(); });
  window.islandTool = spec => {
    if (typeof registry?.registerTool !== 'function') return;
    const unavailable = () => console.info('Optional browser tool unavailable', spec.name);
    try {
      Promise.resolve(registry.registerTool(spec, {signal: life.signal})).catch(unavailable);
    } catch { unavailable(); }
  };
})();
