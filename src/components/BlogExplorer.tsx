"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  Calendar,
  Clock,
  Tag,
  Folder,
  ArrowUpRight,
  LayoutGrid,
  List,
  X,
  Flame,
  ChevronDown,
  ChevronUp,
  ArrowDown,
} from "lucide-react";
import { PostMeta } from "@/lib/posts";
import { buildCategoryTree, matchesCategoryPath } from "@/lib/categories";
import {
  clearBackNavigation,
  consumePendingSidebarFilter,
  isBackNavigation,
  loadExplorerState,
  markRestoreOnBack,
  saveExplorerState,
  shouldRestoreOnBack,
} from "@/lib/explorerState";

export function BlogExplorer({ posts }: { posts: PostMeta[] }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const TAG_LIMIT = 12;
  const [isTagsExpanded, setIsTagsExpanded] = useState(false);

  const INITIAL_BATCH_SIZE = 16;
  const BATCH_SIZE = 12;
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_BATCH_SIZE);
  const loadMoreSentinelRef = useRef<HTMLDivElement>(null);

  const pendingScrollYRef = useRef<number | null>(null);
  const didMountFilterRef = useRef(false);
  const didMountPersistRef = useRef(false);
  const restoredFilterKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const pendingFilter = consumePendingSidebarFilter();
    if (pendingFilter) {
      const cat = pendingFilter.category ?? "ALL";
      const tag = pendingFilter.tag ?? null;
      restoredFilterKeyRef.current = `${cat}\0${tag ?? ""}\0`;
      setSelectedCategory(cat);
      setSelectedTag(tag);
      setSearchQuery("");
      setVisibleCount(INITIAL_BATCH_SIZE);
      window.dispatchEvent(
        new CustomEvent("blog-select-category", { detail: cat })
      );
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.getElementById("posts")?.scrollIntoView({ behavior: "smooth" });
          window.dispatchEvent(new CustomEvent("explorer-scroll-restored"));
        });
      });
    } else if (shouldRestoreOnBack() && isBackNavigation()) {
      const saved = loadExplorerState();
      if (saved) {
        restoredFilterKeyRef.current = `${saved.selectedCategory}\0${saved.selectedTag ?? ""}\0${saved.searchQuery}`;
        setSelectedCategory(saved.selectedCategory);
        setSelectedTag(saved.selectedTag);
        setSearchQuery(saved.searchQuery);
        setViewMode(saved.viewMode);
        setIsTagsExpanded(saved.isTagsExpanded);
        setVisibleCount(saved.visibleCount);
        pendingScrollYRef.current = saved.scrollY;
        window.dispatchEvent(
          new CustomEvent("blog-select-category", {
            detail: saved.selectedCategory,
          })
        );
      }
      setTimeout(() => {
        markRestoreOnBack(false);
        clearBackNavigation();
      }, 400);
    } else {
      setTimeout(() => {
        markRestoreOnBack(false);
        clearBackNavigation();
      }, 400);
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    };
    const handleFocusEvent = () => {
      searchInputRef.current?.focus();
      searchInputRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    };

    const handleSidebarCategory = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail) {
        setSelectedCategory(custom.detail);
        setSelectedTag(null);
      }
    };

    const handleSidebarTag = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail) {
        setSelectedTag(custom.detail);
        setSelectedCategory("ALL");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("focus-blog-search", handleFocusEvent);
    window.addEventListener("sidebar-select-category", handleSidebarCategory);
    window.addEventListener("sidebar-select-tag", handleSidebarTag);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("focus-blog-search", handleFocusEvent);
      window.removeEventListener(
        "sidebar-select-category",
        handleSidebarCategory
      );
      window.removeEventListener("sidebar-select-tag", handleSidebarTag);
    };
  }, []);

  const categoryTree = useMemo(() => buildCategoryTree(posts), [posts]);

  // Current active top-level category if any (for subcategory chips)
  const activeRoot = useMemo(() => {
    if (selectedCategory === "ALL") return null;
    return categoryTree.find(
      (node) =>
        selectedCategory === node.fullPath ||
        selectedCategory.startsWith(node.fullPath + "/")
    );
  }, [categoryTree, selectedCategory]);

  // 태그별 포스트 빈도수 계산 및 내림차순 정렬
  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    posts.forEach((p) => {
      p.tags.forEach((t) => {
        counts[t] = (counts[t] || 0) + 1;
      });
    });
    return counts;
  }, [posts]);

  const allTags = useMemo(() => {
    const tags = Object.keys(tagCounts);
    tags.sort((a, b) => {
      const diff = tagCounts[b] - tagCounts[a];
      if (diff !== 0) return diff;
      return a.localeCompare(b);
    });
    return tags;
  }, [tagCounts]);

  const visibleTags = useMemo(() => {
    if (isTagsExpanded || allTags.length <= TAG_LIMIT) {
      return allTags;
    }
    const base = allTags.slice(0, TAG_LIMIT);
    if (selectedTag && !base.includes(selectedTag)) {
      base.push(selectedTag);
    }
    return base;
  }, [allTags, isTagsExpanded, selectedTag]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesCategory = matchesCategoryPath(
        post.category,
        selectedCategory
      );
      const matchesTag = !selectedTag || post.tags.includes(selectedTag);
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.summary.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q));

      return matchesCategory && matchesTag && matchesSearch;
    });
  }, [posts, selectedCategory, selectedTag, searchQuery]);

  // Reset pagination count on filter or search changes (skipping initial mount/restore)
  const filterKey = `${selectedCategory}\0${selectedTag ?? ""}\0${searchQuery}`;
  useEffect(() => {
    if (!didMountFilterRef.current) {
      didMountFilterRef.current = true;
      return;
    }
    if (restoredFilterKeyRef.current === filterKey) {
      restoredFilterKeyRef.current = null;
      return;
    }
    setVisibleCount(INITIAL_BATCH_SIZE);
  }, [filterKey]);

  // Keep latest filter state in sessionStorage (preserving existing scrollY until post click)
  useEffect(() => {
    if (!didMountPersistRef.current) {
      didMountPersistRef.current = true;
      return;
    }
    const prev = loadExplorerState();
    saveExplorerState({
      selectedCategory,
      selectedTag,
      searchQuery,
      viewMode,
      visibleCount,
      isTagsExpanded,
      scrollY: prev?.scrollY ?? 0,
    });
  }, [selectedCategory, selectedTag, searchQuery, viewMode, visibleCount, isTagsExpanded]);

  // Seamless infinite scroll trigger via IntersectionObserver
  useEffect(() => {
    if (visibleCount >= filteredPosts.length) return;
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) =>
            Math.min(prev + BATCH_SIZE, filteredPosts.length)
          );
        }
      },
      { rootMargin: "600px 0px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [visibleCount, filteredPosts.length]);

  const visiblePosts = useMemo(
    () => filteredPosts.slice(0, visibleCount),
    [filteredPosts, visibleCount]
  );

  // Restore exact scroll position once the restored post slice has rendered
  useEffect(() => {
    if (pendingScrollYRef.current === null) return;
    const targetY = pendingScrollYRef.current;
    pendingScrollYRef.current = null;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (targetY > 0) {
          window.scrollTo({ top: targetY, behavior: "instant" as ScrollBehavior });
        } else {
          document.getElementById("posts")?.scrollIntoView({ behavior: "instant" as ScrollBehavior });
        }
        window.dispatchEvent(new CustomEvent("explorer-scroll-restored"));
      });
    });
  }, [visiblePosts]);

  const handleCategorySelect = (cat: string) => {
    setSelectedCategory(cat);
    window.dispatchEvent(
      new CustomEvent("blog-select-category", { detail: cat })
    );
  };

  const handlePostNavigate = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    saveExplorerState({
      selectedCategory,
      selectedTag,
      searchQuery,
      viewMode,
      visibleCount,
      isTagsExpanded,
      scrollY: window.scrollY,
    });
    markRestoreOnBack(true);
  };

  return (
    <section id="posts" className="py-6 space-y-6 scroll-mt-20">
      {/* Control Bar: Search + Category Filter + View Mode */}
      <div className="group relative rounded-2xl border border-cyan-500/30 bg-[#0b101e]/95 p-4 sm:p-5 shadow-[0_0_20px_rgba(0,243,255,0.1)] flex flex-col gap-4 cyber-corner">
        <span className="cyber-corner-bracket-tl" />
        <span className="cyber-corner-bracket-tr" />
        <span className="cyber-corner-bracket-bl" />
        <span className="cyber-corner-bracket-br" />
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neon-cyan absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="포스트 제목, 요약, 태그 검색... (Ctrl + K)"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl text-sm font-mono bg-black/60 text-white placeholder-slate-500 border border-cyan-500/30 focus:outline-none focus:border-neon-cyan focus:shadow-neon-cyan transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-neon-cyan transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center justify-between md:justify-end gap-2">
            <span className="text-xs font-mono text-slate-400">
              LOGS // <strong className="text-neon-cyan drop-shadow-[0_0_8px_rgba(0,243,255,0.6)]">
                {filteredPosts.length}
              </strong>{" "}
              / {posts.length}
            </span>
            <div className="flex items-center rounded-xl p-1 bg-black/50 border border-cyan-500/30">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-cyan-500/25 text-neon-cyan shadow-neon-cyan"
                    : "text-slate-400 hover:text-white"
                }`}
                title="카드 그리드 뷰"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === "list"
                    ? "bg-cyan-500/25 text-neon-cyan shadow-neon-cyan"
                    : "text-slate-400 hover:text-white"
                }`}
                title="터미널 리스트 뷰"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category Tabs (Root & Subcategories) */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x pb-1 sm:pb-0 sm:flex-wrap">
            <span className="text-xs font-mono text-slate-400 flex items-center gap-1 mr-1 shrink-0">
              <Folder className="w-3.5 h-3.5 text-neon-cyan" />
              <span className="text-neon-cyan">CATEGORY:</span>
            </span>
            <button
              type="button"
              onClick={() => handleCategorySelect("ALL")}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer flex items-center gap-1.5 shrink-0 select-none cyber-chip active:scale-95 ${
                selectedCategory === "ALL"
                  ? "bg-cyan-500/20 text-neon-cyan border border-neon-cyan shadow-neon-cyan font-bold"
                  : "bg-white/5 text-slate-300 hover:bg-cyan-500/10 border border-transparent hover:border-cyan-500/30"
              }`}
            >
              <span>ALL</span>
              <span className="opacity-70 text-[10px]">({posts.length})</span>
            </button>
            {categoryTree.map((node) => {
              const active =
                selectedCategory === node.fullPath ||
                selectedCategory.startsWith(node.fullPath + "/");
              return (
                <button
                  key={node.fullPath}
                  type="button"
                  onClick={() => handleCategorySelect(node.fullPath)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer flex items-center gap-1.5 shrink-0 select-none cyber-chip active:scale-95 ${
                    active
                      ? "bg-cyan-500/20 text-neon-cyan border border-neon-cyan shadow-neon-cyan font-bold"
                      : "bg-white/5 text-slate-300 hover:bg-cyan-500/10 border border-transparent hover:border-cyan-500/30"
                  }`}
                >
                  <span>{node.name}</span>
                  <span className="opacity-70 text-[10px]">({node.count})</span>
                </button>
              );
            })}
          </div>

          {/* Subcategory Secondary Chips (when parent has children) */}
          {activeRoot && activeRoot.children.length > 0 && (
            <div className="flex items-center gap-1.5 pl-3 sm:pl-4 py-1.5 overflow-x-auto no-scrollbar touch-pan-x bg-cyan-500/5 dark:bg-cyan-950/20 rounded-xl border border-cyan-500/20">
              <span className="text-[11px] font-mono text-cyan-500/80 shrink-0 flex items-center gap-1">
                <span>↳</span>
                <span className="font-semibold">{activeRoot.name} Sub:</span>
              </span>
              <button
                type="button"
                onClick={() => handleCategorySelect(activeRoot.fullPath)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all cursor-pointer shrink-0 cyber-chip ${
                  selectedCategory === activeRoot.fullPath
                    ? "bg-cyan-500/30 text-neon-cyan border border-cyan-500/60 font-bold shadow-[0_0_8px_rgba(0,243,255,0.4)]"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                전체 ({activeRoot.count})
              </button>
              {activeRoot.children.map((child) => {
                const isChildActive = selectedCategory === child.fullPath;
                return (
                  <button
                    key={child.fullPath}
                    type="button"
                    onClick={() => handleCategorySelect(child.fullPath)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all cursor-pointer shrink-0 cyber-chip ${
                      isChildActive
                        ? "bg-cyan-500/30 text-neon-cyan border border-cyan-500/60 font-bold shadow-[0_0_8px_rgba(0,243,255,0.4)]"
                        : "text-slate-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <span>{child.name}</span>
                    <span className="opacity-70 text-[10px] ml-1">
                      ({child.count})
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Tag Filter Pills */}
        {allTags.length > 0 && (
          <div className="flex items-center gap-1.5 pt-2 border-t border-cyan-500/15 overflow-x-auto no-scrollbar touch-pan-x pb-1 sm:pb-0 sm:flex-wrap">
            <span className="text-xs font-mono text-slate-400 flex items-center gap-1 mr-1 shrink-0">
              <Tag className="w-3.5 h-3.5 text-neon-pink" />
              <span className="text-neon-pink">TAGS:</span>
            </span>
            {visibleTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(active ? null : tag)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono transition-all cursor-pointer shrink-0 select-none cyber-chip-pink active:scale-95 ${
                    active
                      ? "bg-pink-500/25 text-neon-pink border border-pink-500 shadow-neon-pink font-bold animate-pulse"
                      : "bg-white/[0.04] text-slate-400 hover:text-neon-pink border border-white/10 hover:border-pink-500/40"
                  }`}
                >
                  #{tag}
                </button>
              );
            })}

            {/* Expand / Collapse Button */}
            {allTags.length > TAG_LIMIT && (
              <button
                type="button"
                onClick={() => setIsTagsExpanded(!isTagsExpanded)}
                className="px-2.5 py-1 rounded-full text-[11px] font-mono transition-all cursor-pointer shrink-0 select-none cyber-chip-pink active:scale-95 flex items-center gap-1 bg-pink-500/10 hover:bg-pink-500/20 text-neon-pink border border-pink-500/30 hover:border-pink-500/60 shadow-[0_0_8px_rgba(255,0,127,0.2)] font-semibold"
              >
                {isTagsExpanded ? (
                  <>
                    <span>접기</span>
                    <ChevronUp className="w-3 h-3" />
                  </>
                ) : (
                  <>
                    <span>+{allTags.length - TAG_LIMIT} 더보기</span>
                    <ChevronDown className="w-3 h-3" />
                  </>
                )}
              </button>
            )}

            {selectedTag && (
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className="text-[11px] font-mono text-rose-400 hover:underline ml-1 shrink-0 cursor-pointer"
              >
                [Reset Tag]
              </button>
            )}
          </div>
        )}
      </div>

      {/* Posts Display */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-cyan-500/30 p-12 text-center space-y-3 cyber-corner">
          <p className="font-mono text-base text-neon-cyan">
            [404_NO_MATCHING_LOGS] 조건에 맞는 아카이브가 없습니다.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              handleCategorySelect("ALL");
              setSelectedTag(null);
            }}
            className="px-4 py-2 rounded-xl text-xs font-mono bg-cyan-500/15 text-neon-cyan border border-cyan-500/40 hover:bg-cyan-500/25 shadow-neon-cyan transition-all cursor-pointer"
          >
            필터 초기화
          </button>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visiblePosts.map((post) => (
            <Link
              key={post.slug}
              href={`/posts/${post.slug}`}
              onClick={handlePostNavigate}
              className="group relative rounded-2xl border border-cyan-500/30 bg-[#0b101e]/95 p-5 sm:p-6 hover:border-neon-cyan hover:shadow-neon-cyan transition-all flex flex-col justify-between cyber-box cyber-corner cyber-post-card"
            >
              {/* 4-Corner Reticle Brackets */}
              <span className="cyber-corner-bracket-tl" />
              <span className="cyber-corner-bracket-tr" />
              <span className="cyber-corner-bracket-bl" />
              <span className="cyber-corner-bracket-br" />

              <div className="space-y-3 relative z-10">
                {/* Top Meta Row */}
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-cyan-500/10 text-neon-cyan border border-cyan-500/30 group-hover:shadow-[0_0_10px_rgba(0,243,255,0.4)] font-bold transition-all inline-flex items-center gap-1">
                      {post.category.includes("/") ? (
                        <>
                          <span className="opacity-80">
                            {post.category.split("/")[0]}
                          </span>
                          <span className="text-[10px] text-cyan-500/60 font-mono">
                            ❯
                          </span>
                          <span>
                            {post.category.split("/").slice(1).join("/")}
                          </span>
                        </>
                      ) : (
                        post.category
                      )}
                    </span>
                    {post.featured && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-pink-500/10 text-neon-pink border border-pink-500/40 text-[11px] font-bold shadow-[0_0_10px_rgba(255,0,127,0.3)] animate-pulse">
                        <Flame className="w-3 h-3 text-neon-pink" />
                        <span>PINNED</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-cyan-500/70" />
                      {post.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-pink-500/70" />
                      {post.readingTime}
                    </span>
                  </div>
                </div>

                {/* Title */}
                <h2 className="text-lg sm:text-xl font-black font-cyber tracking-wide text-white group-hover:text-neon-cyan group-hover:drop-shadow-[0_0_10px_#00f3ff] transition-all leading-snug flex items-start justify-between gap-2">
                  <span className="break-words min-w-0 group-hover:hover-glitch">{post.title}</span>
                  <ArrowUpRight className="w-5 h-5 shrink-0 opacity-40 group-hover:opacity-100 group-hover:translate-x-1 group-hover:-translate-y-1 transition-all text-neon-cyan group-hover:drop-shadow-[0_0_8px_#00f3ff]" />
                </h2>

                {/* Summary */}
                <p className="text-xs sm:text-sm text-slate-300 line-clamp-3 leading-relaxed">
                  {post.summary}
                </p>
              </div>

              {/* Tags Footer */}
              <div className="pt-4 mt-4 border-t border-white/10 flex flex-wrap items-center gap-1.5">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-black/50 text-slate-400 group-hover:text-slate-200 border border-cyan-500/20"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-cyan-500/30 bg-[#0b101e]/95 divide-y divide-cyan-500/15 overflow-hidden cyber-corner">
          {visiblePosts.map((post) => (
            <Link
              key={post.slug}
              href={`/posts/${post.slug}`}
              onClick={handlePostNavigate}
              className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 sm:p-5 hover:bg-cyan-500/[0.08] hover:border-l-4 hover:border-neon-cyan hover:translate-x-1.5 transition-all cyber-post-card"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="text-neon-cyan font-bold inline-flex items-center gap-1">
                    [
                    {post.category.includes("/") ? (
                      <>
                        <span className="opacity-80">
                          {post.category.split("/")[0]}
                        </span>
                        <span className="text-[10px] text-cyan-500/60 font-mono">
                          ❯
                        </span>
                        <span>
                          {post.category.split("/").slice(1).join("/")}
                        </span>
                      </>
                    ) : (
                      post.category
                    )}
                    ]
                  </span>
                  <span className="text-slate-400">{post.date}</span>
                  <span className="text-slate-400">· {post.readingTime}</span>
                </div>
                <h3 className="text-base sm:text-lg font-black font-cyber tracking-wide text-white group-hover:text-neon-cyan group-hover:drop-shadow-[0_0_8px_#00f3ff] transition-all truncate group-hover:hover-glitch">
                  {post.title}
                </h3>
                <p className="text-xs text-slate-400 truncate">
                  {post.summary}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {post.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="text-[11px] font-mono px-2 py-0.5 rounded bg-black/40 text-slate-400 border border-cyan-500/20"
                  >
                    #{tag}
                  </span>
                ))}
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-neon-cyan group-hover:drop-shadow-[0_0_6px_#00f3ff] ml-1 group-hover:translate-x-1 group-hover:-translate-y-1 transition-all" />
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Progressive Infinite Scroll Sentinel & Load More Action */}
      {filteredPosts.length > visibleCount && (
        <div
          ref={loadMoreSentinelRef}
          className="pt-6 pb-2 flex flex-col sm:flex-row items-center justify-center gap-3 animate-fadeIn"
        >
          <button
            type="button"
            onClick={() =>
              setVisibleCount((prev) =>
                Math.min(prev + BATCH_SIZE, filteredPosts.length)
              )
            }
            className="w-full sm:w-auto px-6 py-3 rounded-2xl text-xs font-mono font-bold text-neon-cyan bg-cyan-500/10 hover:bg-cyan-500/20 active:bg-cyan-500/30 border border-cyan-500/40 hover:border-neon-cyan shadow-sm hover:shadow-neon-cyan transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 group"
          >
            <ArrowDown className="w-4 h-4 text-neon-cyan group-hover:translate-y-0.5 transition-transform" />
            <span>더 많은 로그 로드 (+{Math.min(BATCH_SIZE, filteredPosts.length - visibleCount)} MORE)</span>
            <span className="text-[11px] font-chakra px-2 py-0.5 rounded bg-black/50 border border-cyan-500/30 text-slate-300">
              {visibleCount} / {filteredPosts.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setVisibleCount(filteredPosts.length)}
            className="text-[11px] font-mono text-slate-400 hover:text-white px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer active:scale-95"
          >
            전체 한 번에 보기 ({filteredPosts.length}개)
          </button>
        </div>
      )}

      {/* End of logs badge */}
      {filteredPosts.length > INITIAL_BATCH_SIZE && visibleCount >= filteredPosts.length && (
        <div className="pt-6 pb-2 text-center animate-fadeIn">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-mono text-slate-400 bg-white/[0.02] border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-pulse" />
            <span>// END OF LOG ARCHIVE · TOTAL {filteredPosts.length} POSTS LOADED //</span>
          </span>
        </div>
      )}
    </section>
  );
}
