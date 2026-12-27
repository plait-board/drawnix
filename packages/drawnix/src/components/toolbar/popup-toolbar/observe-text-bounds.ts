import { getTextManages } from '@plait/common';
import type { PlaitElement } from '@plait/core';
import { PlaitDrawElement } from '@plait/draw';

// The text root can finish measuring after the last board operation. In
// particular, leaving edit mode may resize a preview without changing the model.
export function observeTextBounds(elements: PlaitElement[], update: () => void) {
  const texts = elements.filter(PlaitDrawElement.isText);
  if (!texts.length) return;

  const observer = new MutationObserver(update);
  for (const text of texts) {
    const box = getTextManages(text)[0]?.foreignObject;
    if (box) observer.observe(box, { attributeFilter: ['width', 'height'] });
  }
  return () => observer.disconnect();
}
