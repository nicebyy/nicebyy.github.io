"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";
import { ContactModal } from "./ContactModal";
import { PostMeta } from "@/lib/posts";
import { siteConfig } from "@/config/site";
import { useThemeMode } from "@/lib/useThemeMode";
import { markBackNavigation } from "@/lib/explorerState";

const CyberCursor = dynamic(
  () => import("./CyberCursor").then((mod) => mod.CyberCursor),
  { ssr: false }
);

const IsolatedAtmosphere = dynamic(
  () => import("./IsolatedAtmosphere").then((mod) => mod.IsolatedAtmosphere),
  { ssr: false }
);

const CyberBootSequence = dynamic(
  () => import("./CyberBootSequence").then((mod) => mod.CyberBootSequence),
  { ssr: false }
);

const CyberScrollTop = dynamic(
  () => import("./CyberScrollTop").then((mod) => mod.CyberScrollTop),
  { ssr: false }
);

export type NavSection =
  | "dashboard"
  | "posts"
  | "projects"
  | "about"
  | "career"
  | "studio";

export function AppShell({
  posts,
  children,
}: {
  posts: PostMeta[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { themeMode, toggleThemeMode } = useThemeMode();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSection>("dashboard");
  const [cursorMode, setCursorMode] = useState<"cyber" | "native">("cyber");
  const [rainAudio, setRainAudio] = useState(false);
  const [bootGlitch, setBootGlitch] = useState(true);

  // Stop cyber-only cursor/audio state when switching to Standard Dark Mode
  useEffect(() => {
    if (themeMode === "dark") {
      document.body.classList.remove("cyber-cursor-active");
      setRainAudio(false);
      window.dispatchEvent(new CustomEvent("rain-audio-state", { detail: false }));
    }
  }, [themeMode]);

  // Global event listener for opening contact modal & tracking browser back navigation
  useEffect(() => {
    const handleOpenContact = () => setIsContactOpen(true);
    const handlePopState = () => markBackNavigation();
    window.addEventListener("open-contact-modal", handleOpenContact);
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("open-contact-modal", handleOpenContact);
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  // Sync procedural rain audio state across footer / HUD / terminal CLI
  useEffect(() => {
    const handleRainState = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === "boolean") {
        setRainAudio(custom.detail);
      }
    };
    window.addEventListener("rain-audio-state", handleRainState);
    return () => {
      window.removeEventListener("rain-audio-state", handleRainState);
    };
  }, []);

  const toggleRainAudio = () => {
    window.dispatchEvent(new CustomEvent("toggle-rain-audio"));
  };

  // Performance: Pause CSS animations across the blog when browser tab is inactive (0% idle CPU)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        document.documentElement.classList.add("tab-inactive");
      } else {
        document.documentElement.classList.remove("tab-inactive");
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("kimgatta_sidebar_collapsed");
    if (saved === "true") {
      setIsCollapsed(true);
    }
    const savedCursor = localStorage.getItem("kimgatta_cursor_mode");
    if (savedCursor === "native") {
      setCursorMode("native");
    }
    const savedBoot = localStorage.getItem("kimgatta_boot_glitch");
    if (savedBoot === "off") {
      setBootGlitch(false);
    }

    const handleToggleBoot = (e: Event) => {
      const custom = e as CustomEvent<boolean | undefined>;
      if (typeof custom.detail === "boolean") {
        setBootGlitch(custom.detail);
      }
    };
    window.addEventListener("toggle-boot-glitch", handleToggleBoot);
    return () => {
      window.removeEventListener("toggle-boot-glitch", handleToggleBoot);
    };
  }, []);

  const toggleCursorMode = () => {
    const next = cursorMode === "cyber" ? "native" : "cyber";
    setCursorMode(next);
    try {
      localStorage.setItem("kimgatta_cursor_mode", next);
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent("toggle-cursor-mode", { detail: next }));
  };

  const toggleBootGlitch = () => {
    const next = !bootGlitch;
    setBootGlitch(next);
    try {
      localStorage.setItem("kimgatta_boot_glitch", next ? "on" : "off");
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent("toggle-boot-glitch", { detail: next }));
  };

  // Update activeSection on pathname changes and on scroll with RAF throttling
  useEffect(() => {
    if (pathname.startsWith("/about")) {
      setActiveSection("about");
      return;
    }
    if (pathname.startsWith("/projects")) {
      setActiveSection("projects");
      return;
    }
    if (pathname.startsWith("/career")) {
      setActiveSection("career");
      return;
    }
    if (pathname.startsWith("/studio")) {
      setActiveSection("studio");
      return;
    }
    if (pathname.startsWith("/posts/")) {
      setActiveSection("posts");
      return;
    }

    if (pathname === "/") {
      let rafId: number | null = null;

      const updateActiveSection = () => {
        rafId = null;
        const postsEl = document.getElementById("posts");
        const projectsEl = document.getElementById("projects");
        const triggerY = Math.max(180, Math.round(window.innerHeight * 0.28));

        if (postsEl && postsEl.getBoundingClientRect().top <= triggerY) {
          setActiveSection("posts");
        } else if (
          projectsEl &&
          projectsEl.getBoundingClientRect().top <= triggerY
        ) {
          setActiveSection("projects");
        } else {
          setActiveSection("dashboard");
        }
      };

      const scheduleUpdate = () => {
        if (rafId !== null) return;
        rafId = requestAnimationFrame(updateActiveSection);
      };

      if (typeof window !== "undefined") {
        if (window.location.hash === "#posts") {
          setActiveSection("posts");
        } else if (window.location.hash === "#projects") {
          setActiveSection("projects");
        } else {
          updateActiveSection();
        }
      }

      window.addEventListener("scroll", scheduleUpdate, { passive: true });
      window.addEventListener("resize", scheduleUpdate, { passive: true });
      window.addEventListener("explorer-scroll-restored", updateActiveSection);

      return () => {
        if (rafId !== null) cancelAnimationFrame(rafId);
        window.removeEventListener("scroll", scheduleUpdate);
        window.removeEventListener("resize", scheduleUpdate);
        window.removeEventListener(
          "explorer-scroll-restored",
          updateActiveSection
        );
      };
    }
  }, [pathname]);

  const setCollapsedState = (collapsed: boolean) => {
    setIsCollapsed(collapsed);
    try {
      localStorage.setItem("kimgatta_sidebar_collapsed", String(collapsed));
    } catch {
      // ignore
    }
  };

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("kimgatta_sidebar_collapsed", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <div className="min-h-screen w-full max-w-full flex flex-col relative overflow-x-clip">
      {themeMode === "cyber" && (
        <>
          <CyberBootSequence />
          <IsolatedAtmosphere />
          <CyberCursor />
        </>
      )}
      <CyberScrollTop />
      <Navbar
        isSidebarCollapsed={isCollapsed}
        onToggleSidebar={toggleCollapse}
        onOpenMobileSidebar={() => setIsMobileOpen(true)}
        onOpenContact={() => setIsContactOpen(true)}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
      />

      <div className="flex-1 w-full max-w-full min-w-0 flex relative z-10">
        <Sidebar
          posts={posts}
          isCollapsed={isCollapsed}
          onToggleCollapse={toggleCollapse}
          onSetCollapsed={setCollapsedState}
          isMobileOpen={isMobileOpen}
          onCloseMobile={() => setIsMobileOpen(false)}
          onOpenContact={() => setIsContactOpen(true)}
          activeSection={activeSection}
          onSelectSection={setActiveSection}
        />

        <ContactModal
          isOpen={isContactOpen}
          onClose={() => setIsContactOpen(false)}
        />

        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <main className="flex-1 max-w-6xl w-full min-w-0 mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6">
            {children}
          </main>

          <footer
            className={`border-t backdrop-blur-md py-6 mt-8 sm:mt-12 transition-colors ${
              themeMode === "dark"
                ? "border-slate-800 bg-[#0d1117]/95"
                : "border-cyan-500/20 bg-[#060911]/90"
            }`}
          >
            <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-chakra tracking-wider text-slate-400">
              <div className="flex items-center gap-2 text-[11px] sm:text-xs text-center sm:text-left">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    themeMode === "dark"
                      ? "bg-sky-400"
                      : "bg-neon-cyan shadow-[0_0_8px_#00f3ff]"
                  }`}
                />
                <span>
                  © {new Date().getFullYear()} {siteConfig.author} (@
                  {siteConfig.githubUsername}). POWERED BY NEXT.JS & GITHUB PAGES.
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
                <button
                  type="button"
                  onClick={toggleThemeMode}
                  title={
                    themeMode === "cyber"
                      ? "일반 다크 테마로 전환 (가독성 모드)"
                      : "사이버펑크 테마로 전환"
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-mono transition-all cursor-pointer active:scale-95 ${
                    themeMode === "dark"
                      ? "border-slate-700 bg-slate-800/80 text-slate-200 hover:border-sky-400/60 hover:text-sky-300"
                      : "border-cyan-500/40 bg-cyan-500/10 text-neon-cyan hover:bg-cyan-500/20"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      themeMode === "dark"
                        ? "bg-sky-400"
                        : "bg-neon-cyan shadow-[0_0_6px_#00f3ff]"
                    }`}
                  />
                  <span>THEME: {themeMode === "dark" ? "DARK" : "CYBER"}</span>
                </button>

                {themeMode === "cyber" && (
                  <>
                    <button
                      type="button"
                      onClick={toggleBootGlitch}
                      title="초기 접속 및 새로고침 치지직 CRT 부팅 연출 전환"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-mono transition-all cursor-pointer active:scale-95 ${
                        bootGlitch
                          ? "border-cyan-500/50 bg-cyan-500/15 text-neon-cyan shadow-[0_0_8px_rgba(0,243,255,0.25)]"
                          : "border-cyan-500/30 bg-black/40 text-slate-400 hover:text-white"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          bootGlitch
                            ? "bg-neon-cyan shadow-[0_0_6px_#00f3ff]"
                            : "bg-slate-500"
                        }`}
                      />
                      <span>BOOT: {bootGlitch ? "ON" : "OFF"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleRainAudio}
                      title="사이버펑크 빗소리 앰비언스 전환"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-mono transition-all cursor-pointer active:scale-95 ${
                        rainAudio
                          ? "border-pink-500/50 bg-pink-500/15 text-neon-pink shadow-[0_0_10px_rgba(255,0,127,0.25)]"
                          : "border-cyan-500/30 bg-black/40 text-slate-300 hover:bg-cyan-500/10 hover:border-cyan-400 hover:text-neon-cyan"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          rainAudio
                            ? "bg-neon-pink shadow-[0_0_6px_#ff007f] animate-pulse"
                            : "bg-slate-500"
                        }`}
                      />
                      <span>RAIN: {rainAudio ? "ON" : "OFF"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleCursorMode}
                      title="마우스 커서 스타일 전환 (사이버펑크 / 시스템 기본)"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-cyan-500/30 bg-black/40 hover:bg-cyan-500/10 hover:border-cyan-400 text-[10px] font-mono text-slate-300 hover:text-neon-cyan transition-all cursor-pointer active:scale-95"
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          cursorMode === "cyber"
                            ? "bg-neon-cyan shadow-[0_0_6px_#00f3ff]"
                            : "bg-slate-500"
                        }`}
                      />
                      <span>CURSOR: {cursorMode === "cyber" ? "CYBER" : "SYSTEM"}</span>
                    </button>
                  </>
                )}

                <a
                  href={siteConfig.social.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={
                    themeMode === "dark"
                      ? "hover:text-sky-400 transition-colors"
                      : "hover:text-neon-cyan drop-shadow-[0_0_8px_#00f3ff] transition-colors"
                  }
                >
                  GITHUB // @{siteConfig.githubUsername}
                </a>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
