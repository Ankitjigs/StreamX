import { useEffect, useState } from "react";
import type { VideoCategory, VideoItem } from "../../../shared/types";
import { cn } from "../../../shared/utils/cn";

interface HeaderProps {
  onClosePlayer: () => void;
  onSetActiveFilter: (filter: "All" | VideoCategory) => void;
  activeFilter: "All" | VideoCategory;
  groupedVideos: Record<VideoCategory, VideoItem[]>;
}

export function Header({
  onClosePlayer,
  onSetActiveFilter,
  activeFilter,
  groupedVideos,
}: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = (): void => {
      const nextScrolled = window.scrollY > 10;
      setIsScrolled((previous) =>
        previous === nextScrolled ? previous : nextScrolled,
      );
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <header
        className={cn(
          "stream-header sticky top-0 z-10 mb-3 border-b border-white/10",
          isScrolled && "is-scrolled",
        )}
      >
        <div className="mx-auto flex max-w-345 items-center gap-2.5 px-4 py-2.5 md:gap-4 md:py-3">
          <div className="flex items-center gap-2 text-[1.12rem] font-semibold tracking-tight text-white md:text-[1.95rem]">
            <button
              type="button"
              className="stream-brand cursor-pointer border-0 bg-transparent px-0 py-0 text-left text-inherit"
              onClick={onClosePlayer}
            >
              <img
                className="h-9 w-9 md:h-10 md:w-10"
                src="/logo.png"
                alt="StreamX logo"
                loading="lazy"
              />
              <strong>StreamX</strong>
            </button>
          </div>

          <label className="stream-search ml-0 min-w-0 flex-1 md:ml-4">
            <span className="material-symbols-rounded text-[1.2rem] text-white/58">
              search
            </span>
            <input
              type="search"
              placeholder="Search for videos..."
              aria-label="Search for videos"
            />
          </label>

          <div className="ml-auto flex items-center gap-1 md:gap-2">
            <button
              type="button"
              className="stream-icon-btn"
              aria-label="Upload video"
            >
              <span className="material-symbols-rounded" aria-hidden="true">
                account_circle
              </span>
            </button>
          </div>
        </div>

        <div className="stream-category-wrap mx-auto flex max-w-345 gap-2 overflow-x-auto px-4 pb-3 no-scrollbar md:gap-4 md:pb-4">
          <button
            type="button"
            className={cn(
              "stream-category-chip",
              activeFilter === "All"
                ? "is-active"
                : "border-white/25 bg-white/11 text-white/90 hover:bg-white/18",
            )}
            onClick={() => onSetActiveFilter("All")}
          >
            All
          </button>

          {(Object.keys(groupedVideos) as VideoCategory[]).map((category) => (
            <button
              key={category}
              type="button"
              className={cn(
                "stream-category-chip",
                activeFilter === category
                  ? "is-active"
                  : "border-white/25 bg-white/11 text-white/90 hover:bg-white/18",
              )}
              onClick={() => onSetActiveFilter(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </header>
    </>
  );
}
