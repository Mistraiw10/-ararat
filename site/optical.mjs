export function initOpticalAlignment() {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return;
  const markers = new WeakMap();
  const items = [...document.querySelectorAll('[data-optical]')];
  for (const element of items) {
    const marker = document.createElement('span');
    marker.className = 'baseline-marker';
    marker.setAttribute('aria-hidden', 'true');
    element.append(marker);
    markers.set(element, marker);
  }

  const range = document.createRange();
  function align(element) {
    const box = element.getBoundingClientRect();
    const marker = markers.get(element).getClientRects()[0];
    if (!box.height || !marker) return;
    const style = getComputedStyle(element);
    context.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(' ');
    const baseline = marker.top;
    const lineHeight = parseFloat(style.lineHeight);
    const words = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const word of node.data.matchAll(/\S+/gu)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const metrics = context.measureText(word[0]);
        for (const rect of range.getClientRects()) words.push({ top: rect.top, metrics });
      }
    }
    if (!words.length || !lineHeight) return;
    // The marker exposes the last line's baseline. Wrapped lines share its line height.
    const lastTop = Math.max(...words.map(word => word.top));
    let top = Infinity;
    let bottom = -Infinity;
    for (const word of words) {
      const y = baseline - Math.round((lastTop - word.top) / lineHeight) * lineHeight;
      top = Math.min(top, y - word.metrics.actualBoundingBoxAscent);
      bottom = Math.max(bottom, y + word.metrics.actualBoundingBoxDescent);
    }
    const shift = box.top + (box.height - top - bottom) / 2;
    element.style.setProperty('--optical-y', Math.round(shift * 4) / 4 + 'px');
    if (element.dataset.inkInset) {
      const inset = (box.height - (bottom - top)) / 2;
      element.parentElement.style.setProperty('--ink-' + element.dataset.inkInset, inset + 'px');
    }
  }

  const observer = new ResizeObserver(entries => entries.forEach(({ target }) => align(target)));
  items.forEach(element => observer.observe(element));
  document.fonts.ready.then(() => items.forEach(align));
}
