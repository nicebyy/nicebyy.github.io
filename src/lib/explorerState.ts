export interface ExplorerSavedState {
  selectedCategory: string;
  selectedTag: string | null;
  searchQuery: string;
  viewMode: "grid" | "list";
  visibleCount: number;
  isTagsExpanded: boolean;
  scrollY: number;
}

export interface PendingSidebarFilter {
  category?: string;
  tag?: string | null;
}

const EXPLORER_STATE_KEY = "kimgatta_explorer_state";
const RESTORE_ON_BACK_KEY = "kimgatta_restore_on_back";
const BACK_NAV_AT_KEY = "kimgatta_back_nav_at";
const PENDING_SIDEBAR_FILTER_KEY = "kimgatta_pending_sidebar_filter";

export function markBackNavigation(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(BACK_NAV_AT_KEY, String(Date.now()));
  } catch {
    // ignore
  }
}

export function isBackNavigation(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = sessionStorage.getItem(BACK_NAV_AT_KEY);
    if (raw && Date.now() - Number(raw) < 3000) {
      return true;
    }
    const navEntries = performance.getEntriesByType?.("navigation") as
      | PerformanceNavigationTiming[]
      | undefined;
    if (navEntries && navEntries[0]?.type === "back_forward") {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function clearBackNavigation(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(BACK_NAV_AT_KEY);
  } catch {
    // ignore
  }
}

export function saveExplorerState(state: ExplorerSavedState): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(EXPLORER_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota or privacy mode errors
  }
}

export function loadExplorerState(): ExplorerSavedState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(EXPLORER_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ExplorerSavedState>;
    return {
      selectedCategory:
        typeof parsed.selectedCategory === "string"
          ? parsed.selectedCategory
          : "ALL",
      selectedTag:
        typeof parsed.selectedTag === "string" ? parsed.selectedTag : null,
      searchQuery:
        typeof parsed.searchQuery === "string" ? parsed.searchQuery : "",
      viewMode: parsed.viewMode === "list" ? "list" : "grid",
      visibleCount:
        typeof parsed.visibleCount === "number" && parsed.visibleCount > 0
          ? parsed.visibleCount
          : 16,
      isTagsExpanded: Boolean(parsed.isTagsExpanded),
      scrollY:
        typeof parsed.scrollY === "number" && parsed.scrollY >= 0
          ? parsed.scrollY
          : 0,
    };
  } catch {
    return null;
  }
}

export function markRestoreOnBack(enabled = true): void {
  if (typeof window === "undefined") return;
  try {
    if (enabled) {
      sessionStorage.setItem(RESTORE_ON_BACK_KEY, "1");
    } else {
      sessionStorage.removeItem(RESTORE_ON_BACK_KEY);
    }
  } catch {
    // ignore
  }
}

export function shouldRestoreOnBack(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(RESTORE_ON_BACK_KEY) === "1";
  } catch {
    return false;
  }
}

export function savePendingSidebarFilter(filter: PendingSidebarFilter): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(PENDING_SIDEBAR_FILTER_KEY, JSON.stringify(filter));
    sessionStorage.removeItem(RESTORE_ON_BACK_KEY);
  } catch {
    // ignore
  }
}

export function consumePendingSidebarFilter(): PendingSidebarFilter | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(PENDING_SIDEBAR_FILTER_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(PENDING_SIDEBAR_FILTER_KEY);
    return JSON.parse(raw) as PendingSidebarFilter;
  } catch {
    return null;
  }
}
