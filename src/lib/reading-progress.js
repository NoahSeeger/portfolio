// 0 at the top of the page, 1 once the end of the article reaches the bottom of
// the viewport. Returns null when the article fits on screen without scrolling.
export function readingProgress({ scrollY, viewportHeight, articleBottom }) {
  const distance = articleBottom - viewportHeight;
  if (distance <= 0) return null;
  return Math.min(1, Math.max(0, scrollY / distance));
}
