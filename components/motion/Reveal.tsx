"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Scroll-reveal wrapper.
 *
 * The effect writes to the DOM node directly (a dataset flag plus a class) rather
 * than holding React state: the observer is an external system, and a reveal is
 * not something the component tree needs to re-render for. Content is only hidden
 * once the effect has run, so without JavaScript — or for a crawler — everything
 * is visible. `prefers-reduced-motion` shows the content immediately with no
 * transform (see the reduced-motion block in globals.css).
 */
export function Reveal({
  children,
  as: Tag = "div",
  delay = 0,
  className,
  threshold = 0.18,
}: {
  children: ReactNode;
  as?: ElementType;
  delay?: 0 | 1 | 2 | 3 | 4;
  className?: string;
  threshold?: number;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion || typeof IntersectionObserver === "undefined") {
      node.dataset.revealed = "true";
      return;
    }

    node.classList.add("reveal-ready");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            node.dataset.revealed = "true";
            observer.disconnect();
          }
        }
      },
      { threshold, rootMargin: "0px 0px -8% 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return (
    <Tag
      ref={ref}
      data-revealed="false"
      className={cn(delay > 0 && `delay-${delay}`, className)}
    >
      {children}
    </Tag>
  );
}
