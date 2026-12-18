import { useEffect, useState } from 'react';

/** Whether the element is in the viewport; pass it with the returned ref callback */
export function useInView<T extends Element>() {
  const [element, setElement] = useState<T | null>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setIsInView(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);

  return { ref: setElement, isInView };
}
