// Reuse an existing in-memory lookup during one render pass. No storage or network.
(() => {
  'use strict';
  const build = window.placeCanonMap;
  if (typeof build !== 'function') return;
  let source, size, index;
  function clear() {
    index = undefined;
    source = undefined;
  }
  window.placeCanonMap = function () {
    if (typeof records === 'undefined' || !Array.isArray(records) || arguments.length)
      return build.apply(this, arguments);
    if (index && source === records && size === records.length) return index;
    const next = build.call(this);
    if (!index) Promise.resolve().then(clear);
    source = records;
    size = records.length;
    index = next;
    return next;
  };
})();
