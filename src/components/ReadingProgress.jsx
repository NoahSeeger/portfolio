import { useEffect, useRef } from "react";
import { readingProgress } from "../lib/reading-progress";

export function ReadingProgress({ articleRef }) {
  const barRef = useRef(null);

  useEffect(() => {
    const article = articleRef.current;
    if (!article) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = readingProgress({
        scrollY: window.scrollY,
        viewportHeight: window.innerHeight,
        articleBottom: article.getBoundingClientRect().bottom + window.scrollY,
      });
      // Written directly so that scrolling does not re-render the article.
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress ?? 0})`;
    };
    const schedule = () => { frame ||= window.requestAnimationFrame(update); };
    // Late images and highlighted code change the article's height.
    const resize = window.ResizeObserver ? new window.ResizeObserver(schedule) : null;
    resize?.observe(article);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      window.cancelAnimationFrame(frame);
      resize?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [articleRef]);

  return <div className="reading-progress" aria-hidden="true"><div ref={barRef} /></div>;
}
