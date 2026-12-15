"use client";

import React, { useEffect, useState } from "react";
import { ListTree, ArrowUp, X, ZoomIn } from "lucide-react";
import { TocItem } from "@/lib/posts";

export function PostEnhancer({ toc }: { toc: TocItem[] }) {
  const [activeId, setActiveId] = useState<string>("");
  const [progress, setProgress] = useState(0);
  const [zoomedImage, setZoomedImage] = useState<{
    src: string;
    alt: string;
  } | null>(null);

  useEffect(() => {
    if (!zoomedImage) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomedImage(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [zoomedImage]);

  useEffect(() => {
    // 1. Reading progress bar with RAF throttling to eliminate layout thrashing
    let scrollRaf: number | null = null;
    const handleScroll = () => {
      if (scrollRaf !== null) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = null;
        const scrollTop = window.scrollY;
        const docHeight =
          document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
        setProgress(pct);
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    // 2. Add Code Block Language Badge & Copy buttons to all <pre> blocks
    const preBlocks = document.querySelectorAll(".prose-cyber pre");
    preBlocks.forEach((pre) => {
      const wrapper = pre as HTMLElement;
      wrapper.style.position = "relative";

      // Detect language from code class (e.g. language-typescript, language-bash)
      const codeEl = pre.querySelector("code");
      if (!wrapper.querySelector(".cyber-code-lang-badge")) {
        let lang = "";
        if (codeEl) {
          for (const cls of Array.from(codeEl.classList)) {
            if (cls.startsWith("language-")) {
              lang = cls.replace("language-", "").toUpperCase();
              break;
            }
          }
        }
        if (lang) {
          const badge = document.createElement("span");
          badge.className =
            "cyber-code-lang-badge absolute top-2.5 left-3.5 text-[10px] font-mono tracking-wider text-cyan-400/80 font-bold select-none pointer-events-none";
          badge.textContent = `// ${lang}`;
          wrapper.appendChild(badge);
          wrapper.style.paddingTop = "2.25rem";
        }
      }

      if (!pre.querySelector(".copy-code-btn")) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className =
          "copy-code-btn absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md text-[11px] font-mono bg-white/10 hover:bg-cyan-500/25 text-slate-300 hover:text-neon-cyan border border-white/15 hover:border-cyan-400/50 transition-all cursor-pointer active:scale-95";
        btn.textContent = "COPY";

        btn.addEventListener("click", () => {
          const text = codeEl ? codeEl.textContent || "" : pre.textContent || "";
          navigator.clipboard.writeText(text);
          btn.textContent = "COPIED!";
          btn.classList.add("text-neon-green", "border-emerald-500/50");
          setTimeout(() => {
            btn.textContent = "COPY";
            btn.classList.remove("text-neon-green", "border-emerald-500/50");
          }, 1800);
        });

        wrapper.appendChild(btn);
      }
    });

    // 2.5 Group consecutive ### Java and ### Kotlin sections into interactive Language Tabs
    const tabActivators: Array<(lang: "java" | "kotlin", persist?: boolean) => void> = [];
    const proseRoot = document.querySelector(".prose-cyber");
    if (proseRoot) {
      const h3Els = Array.from(proseRoot.querySelectorAll("h3")) as HTMLElement[];
      for (const javaHeading of h3Els) {
        if (javaHeading.closest(".cyber-lang-tabs")) continue;
        const javaLabel = (javaHeading.textContent || "").replace(/[#✓]/g, "").trim().toLowerCase();
        if (javaLabel !== "java") continue;

        const javaNodes: ChildNode[] = [];
        let cursor: ChildNode | null = javaHeading.nextSibling;
        let kotlinHeading: HTMLElement | null = null;

        while (cursor) {
          if (cursor instanceof HTMLElement) {
            const tag = cursor.tagName;
            if (tag === "H2" || tag === "HR") break;
            if (tag === "H3") {
              const kLabel = (cursor.textContent || "").replace(/[#✓]/g, "").trim().toLowerCase();
              if (kLabel === "kotlin") {
                kotlinHeading = cursor;
              }
              break;
            }
          }
          javaNodes.push(cursor);
          cursor = cursor.nextSibling;
        }

        if (!kotlinHeading) continue;

        const kotlinNodes: ChildNode[] = [];
        cursor = kotlinHeading.nextSibling;
        while (cursor) {
          if (cursor instanceof HTMLElement) {
            const tag = cursor.tagName;
            if (tag === "H2" || tag === "H3" || tag === "HR") break;
          }
          kotlinNodes.push(cursor);
          cursor = cursor.nextSibling;
        }

        const hasJavaPre = javaNodes.some(
          (n) => n instanceof HTMLElement && (n.tagName === "PRE" || n.querySelector("pre"))
        );
        const hasKotlinPre = kotlinNodes.some(
          (n) => n instanceof HTMLElement && (n.tagName === "PRE" || n.querySelector("pre"))
        );
        if (!hasJavaPre || !hasKotlinPre) continue;

        const tabsContainer = document.createElement("div");
        tabsContainer.className = "cyber-lang-tabs";

        const tabBar = document.createElement("div");
        tabBar.className = "cyber-lang-tabbar";
        tabBar.setAttribute("role", "tablist");
        tabBar.setAttribute("aria-label", "풀이 언어 선택");

        const tabGroup = document.createElement("div");
        tabGroup.className = "cyber-lang-tab-group";

        const javaBtn = document.createElement("button");
        javaBtn.type = "button";
        javaBtn.className = "cyber-lang-tab";
        javaBtn.setAttribute("role", "tab");
        javaBtn.setAttribute("data-tab-lang", "java");
        javaBtn.textContent = "Java";

        const kotlinBtn = document.createElement("button");
        kotlinBtn.type = "button";
        kotlinBtn.className = "cyber-lang-tab";
        kotlinBtn.setAttribute("role", "tab");
        kotlinBtn.setAttribute("data-tab-lang", "kotlin");
        kotlinBtn.textContent = "Kotlin";

        const hintEl = document.createElement("span");
        hintEl.className = "cyber-lang-hint";
        hintEl.textContent = "// SWITCH LANGUAGE";

        tabGroup.appendChild(javaBtn);
        tabGroup.appendChild(kotlinBtn);
        tabBar.appendChild(tabGroup);
        tabBar.appendChild(hintEl);

        const javaPanel = document.createElement("div");
        javaPanel.className = "cyber-lang-panel";
        javaPanel.setAttribute("role", "tabpanel");
        javaPanel.setAttribute("data-panel-lang", "java");

        const kotlinPanel = document.createElement("div");
        kotlinPanel.className = "cyber-lang-panel";
        kotlinPanel.setAttribute("role", "tabpanel");
        kotlinPanel.setAttribute("data-panel-lang", "kotlin");

        javaHeading.parentNode?.insertBefore(tabsContainer, javaHeading);

        javaHeading.classList.add("sr-only");
        kotlinHeading.classList.add("sr-only");
        tabsContainer.appendChild(tabBar);
        tabsContainer.appendChild(javaHeading);
        tabsContainer.appendChild(kotlinHeading);

        javaNodes.forEach((n) => javaPanel.appendChild(n));
        kotlinNodes.forEach((n) => kotlinPanel.appendChild(n));
        tabsContainer.appendChild(javaPanel);
        tabsContainer.appendChild(kotlinPanel);

        const activateLang = (lang: "java" | "kotlin", persist = true) => {
          const isJava = lang === "java";
          javaBtn.classList.toggle("is-active", isJava);
          kotlinBtn.classList.toggle("is-active", !isJava);
          javaBtn.setAttribute("aria-selected", String(isJava));
          kotlinBtn.setAttribute("aria-selected", String(!isJava));
          javaPanel.hidden = !isJava;
          kotlinPanel.hidden = isJava;
          if (persist) {
            try {
              localStorage.setItem("kimgatta_ps_lang", lang);
            } catch {
              // ignore
            }
          }
        };

        let initialLang: "java" | "kotlin" = "java";
        try {
          if (window.location.hash === "#kotlin") {
            initialLang = "kotlin";
          } else if (window.location.hash === "#java") {
            initialLang = "java";
          } else if (localStorage.getItem("kimgatta_ps_lang") === "kotlin") {
            initialLang = "kotlin";
          }
        } catch {
          // ignore
        }

        activateLang(initialLang, false);
        tabActivators.push(activateLang);

        javaBtn.addEventListener("click", () => activateLang("java", true));
        kotlinBtn.addEventListener("click", () => activateLang("kotlin", true));
      }
    }

    const handleActivateLangEvent = (e: Event) => {
      const custom = e as CustomEvent<"java" | "kotlin">;
      if (custom.detail === "java" || custom.detail === "kotlin") {
        tabActivators.forEach((fn) => fn(custom.detail, true));
      }
    };

    const handleHashChange = () => {
      if (window.location.hash === "#kotlin") {
        tabActivators.forEach((fn) => fn("kotlin", true));
      } else if (window.location.hash === "#java") {
        tabActivators.forEach((fn) => fn("java", true));
      }
    };

    window.addEventListener("activate-ps-lang", handleActivateLangEvent);
    window.addEventListener("hashchange", handleHashChange);

    // 3. Add Heading Anchor Copy Buttons to all h2, h3 in article
    const headingEls = Array.from(
      document.querySelectorAll(".prose-cyber h2, .prose-cyber h3")
    ) as HTMLElement[];
    headingEls.forEach((heading) => {
      if (heading.classList.contains("sr-only")) return;
      if (heading.querySelector(".heading-anchor-btn")) return;
      if (!heading.id) return;

      heading.style.position = "relative";
      const anchorBtn = document.createElement("button");
      anchorBtn.type = "button";
      anchorBtn.className =
        "heading-anchor-btn inline-flex items-center justify-center ml-2 text-slate-500 hover:text-neon-cyan transition-colors text-xs font-mono cursor-pointer opacity-40 hover:opacity-100 p-1";
      anchorBtn.title = "이 단락의 다이렉트 URL 복사";
      anchorBtn.setAttribute("aria-label", "섹션 링크 복사");
      anchorBtn.innerHTML = "#";

      anchorBtn.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const hashUrl = `${window.location.origin}${window.location.pathname}#${heading.id}`;
        try {
          await navigator.clipboard.writeText(hashUrl);
          window.history.pushState(null, "", `#${heading.id}`);
          anchorBtn.innerHTML = "✓";
          anchorBtn.classList.add("text-neon-green", "!opacity-100");
          setTimeout(() => {
            anchorBtn.innerHTML = "#";
            anchorBtn.classList.remove("text-neon-green", "!opacity-100");
          }, 1800);
        } catch {
          // ignore
        }
      });

      heading.appendChild(anchorBtn);
    });

    // 4. Add Click-to-Zoom handler to all images inside article
    const images = Array.from(
      document.querySelectorAll(".prose-cyber img")
    ) as HTMLImageElement[];
    const handleImgClick = (e: Event) => {
      const target = e.currentTarget as HTMLImageElement;
      if (target && target.src) {
        setZoomedImage({
          src: target.src,
          alt: target.alt || "",
        });
      }
    };
    images.forEach((img) => {
      if (!img.title) img.title = "클릭하여 원본 크기로 확대";
      img.addEventListener("click", handleImgClick);
    });

    // 5. IntersectionObserver for headings in TOC
    const headings = Array.from(
      document.querySelectorAll(".prose-cyber h2, .prose-cyber h3")
    ).filter((el) => !el.classList.contains("sr-only"));

    let observer: IntersectionObserver | null = null;
    if (headings.length > 0) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && entry.target.id) {
              setActiveId(entry.target.id);
            }
          });
        },
        { rootMargin: "-80px 0px -70% 0px" }
      );
      headings.forEach((h) => observer?.observe(h));
    }

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("activate-ps-lang", handleActivateLangEvent);
      window.removeEventListener("hashchange", handleHashChange);
      if (scrollRaf !== null) cancelAnimationFrame(scrollRaf);
      images.forEach((img) => img.removeEventListener("click", handleImgClick));
      observer?.disconnect();
    };
  }, [toc]);

  return (
    <>
      {/* Top Neon Reading Progress Bar */}
      <div className="fixed top-16 left-0 right-0 z-40 h-0.5 bg-transparent pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-neon-cyan via-purple-500 to-neon-green transition-all duration-75"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Desktop Sticky TOC Sidebar */}
      {toc.length > 0 && (
        <aside className="hidden xl:block w-64 min-w-[16rem] max-w-[16rem] shrink-0">
          <div className="sticky top-24 rounded-2xl border border-cyan-500/30 bg-[#070b14]/85 backdrop-blur-md p-4 space-y-3 shadow-[0_0_20px_rgba(0,243,255,0.08)]">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-neon-cyan border-b border-cyan-500/20 pb-2">
              <ListTree className="w-4 h-4 text-neon-cyan" />
              <span>ON THIS PAGE</span>
            </div>
            <ul className="space-y-1.5 text-xs font-mono">
              {toc.map((item) => (
                <li
                  key={item.id}
                  style={{ paddingLeft: item.level === 3 ? "0.75rem" : "0rem" }}
                >
                  <a
                    href={`#${item.id}`}
                    onClick={() => {
                      if (item.id === "java" || item.id === "kotlin") {
                        window.dispatchEvent(
                          new CustomEvent("activate-ps-lang", { detail: item.id })
                        );
                      }
                    }}
                    className={`block py-1 transition-colors truncate ${
                      activeId === item.id
                        ? "text-neon-cyan font-bold"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {item.level === 3 ? "└ " : ""}
                    {item.text}
                  </a>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="w-full mt-2 pt-2 border-t border-cyan-500/20 flex items-center justify-center gap-1.5 text-[11px] font-mono text-slate-400 hover:text-neon-cyan transition-colors cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>BACK TO TOP</span>
            </button>
          </div>
        </aside>
      )}

      {/* Cyberpunk Image Lightbox Modal */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8"
          onClick={() => setZoomedImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label="이미지 확대 보기"
        >
          <div className="w-full max-w-6xl flex items-center justify-between mb-3 px-2 gap-4">
            <div className="flex items-center gap-2 text-xs font-mono text-neon-cyan min-w-0">
              <ZoomIn className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {zoomedImage.alt || "IMAGE_VIEWER // ORIGINAL RESOLUTION"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setZoomedImage(null)}
              className="min-w-[40px] min-h-[40px] shrink-0 flex items-center justify-center rounded-xl bg-white/10 hover:bg-pink-500/20 text-slate-200 hover:text-neon-pink border border-white/15 hover:border-pink-500/40 transition-all active:scale-95"
              aria-label="닫기"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div
            className="relative max-w-full max-h-[85vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={zoomedImage.src}
              alt={zoomedImage.alt}
              className="max-w-[92vw] max-h-[82vh] w-auto h-auto object-contain rounded-xl border border-cyan-500/40 shadow-[0_0_40px_rgba(0,243,255,0.25)] bg-[#05070e]"
            />
          </div>
          <p className="mt-3 text-[11px] font-mono text-slate-400">
            바깥 영역을 클릭하거나 ESC 키를 누르면 닫힙니다
          </p>
        </div>
      )}
    </>
  );
}
