import type { LucideIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { matchPath, NavLink, useLocation } from "react-router";
import { navFeedback } from "../../lib/haptics";

export interface TabBarItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Only active on an exact match (use for "/"). */
  end?: boolean;
}

interface TabBarProps {
  items: TabBarItem[];
}

/** Index of the tab that owns `pathname` (same rule as NavLink), or -1. */
function activeTabIndex(items: TabBarItem[], pathname: string): number {
  return items.findIndex(
    ({ to, end }) => matchPath({ path: to, end: Boolean(end) }, pathname) !== null,
  );
}

export function TabBar({ items }: TabBarProps) {
  const { pathname } = useLocation();
  const activeIndex = activeTabIndex(items, pathname);

  // One accent-tint indicator slides to the active tab, stretching on the way, and the new
  // icon hops (DESIGN.md §5). `moves` counts switches; two class names restart the stretch.
  const [previousIndex, setPreviousIndex] = useState(activeIndex);
  const [moves, setMoves] = useState(0);
  if (activeIndex !== previousIndex) {
    setPreviousIndex(activeIndex);
    if (previousIndex >= 0 && activeIndex >= 0) setMoves(moves + 1);
  }

  const frameRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const placedRef = useRef(false);

  // Placed straight on the DOM before paint; the first placement does not slide.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    const indicator = indicatorRef.current;
    if (!frame || !indicator) return;

    const place = () => {
      const pill = frame.querySelector<HTMLElement>('[data-tab-pill="active"]');
      if (!pill) {
        indicator.style.opacity = "0";
        placedRef.current = false;
        return;
      }
      const frameBox = frame.getBoundingClientRect();
      const pillBox = pill.getBoundingClientRect();
      const first = !placedRef.current;
      if (first) indicator.style.transition = "none";
      indicator.style.transform = `translate(${pillBox.left - frameBox.left}px, ${pillBox.top - frameBox.top}px)`;
      indicator.style.opacity = "1";
      if (first) {
        void indicator.offsetWidth;
        indicator.style.transition = "";
        placedRef.current = true;
      }
    };

    place();
    // Geist loading late can shift the pill by a pixel or two.
    void document.fonts?.ready.then(place);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(place);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [activeIndex]);

  const stretchClass =
    moves > 0 ? (moves % 2 === 1 ? "moment-tab-stretch" : "moment-tab-stretch-alt") : "";

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border-subtle bg-surface-glass backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div ref={frameRef} className="relative mx-auto h-tabbar max-w-app">
        <span
          ref={indicatorRef}
          aria-hidden="true"
          data-tab-indicator=""
          className="moment-tab-indicator pointer-events-none absolute left-0 top-0 w-14 h-7.5"
        >
          <span
            className={["block size-full rounded-pill bg-accent-tint", stretchClass].join(" ")}
          />
        </span>
        <ul className="relative flex h-full">
          {items.map(({ to, label, icon: Icon, end }, index) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                end={end}
                onClick={() => {
                  if (index !== activeIndex) navFeedback();
                }}
                className={({ isActive }) =>
                  [
                    "flex h-full min-h-touch flex-col items-center justify-center gap-0.5 text-caption transition-colors",
                    isActive ? "text-accent-text font-semibold" : "text-secondary font-medium",
                  ].join(" ")
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      data-tab-pill={isActive ? "active" : ""}
                      className="w-14 h-7.5 rounded-pill inline-flex items-center justify-center"
                    >
                      <Icon
                        aria-hidden
                        size={22}
                        strokeWidth={1.75}
                        className={isActive && moves > 0 ? "moment-tab-icon" : undefined}
                      />
                    </span>
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
