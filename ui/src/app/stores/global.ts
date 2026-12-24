import { useDark, useToggle } from "@vueuse/core";
import { defineStore } from "pinia";
import { ref } from "vue";

const DEFAULT_PRIMARY_COLOR = "#165DFF";
const PRIMARY_COLOR_STORAGE_KEY = "admin-primary-color";
const LAYOUT_MODE_STORAGE_KEY = "admin-layout-mode";
const SIDEBAR_THEME_STORAGE_KEY = "admin-sidebar-theme";
const HEX_COLOR_PATTERN = /^#[0-9A-F]{6}$/i;

export type AdminLayoutMode = "sidebar" | "top";
export type AdminSidebarTheme = "light" | "dark";

export const useGlobalStore = defineStore("admin-global", () => {
  const isDark = useDark();
  const toggleDark = useToggle(isDark);
  const sidebarCollapsed = ref(false);
  const layoutMode = ref<AdminLayoutMode>(readStoredLayoutMode());
  const sidebarTheme = ref<AdminSidebarTheme>(readStoredSidebarTheme());
  const primaryColor = ref(readStoredPrimaryColor());
  const clientFullLogoUrl = ref(localStorage.getItem("clientFullLogoUrl") || "");
  const clientThumbnailLogoUrl = ref(localStorage.getItem("clientThumbnailLogoUrl") || "");

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value;
  }

  function setLayoutMode(mode: AdminLayoutMode) {
    layoutMode.value = mode;
    localStorage.setItem(LAYOUT_MODE_STORAGE_KEY, mode);
  }

  function setSidebarTheme(theme: AdminSidebarTheme) {
    sidebarTheme.value = theme;
    localStorage.setItem(SIDEBAR_THEME_STORAGE_KEY, theme);
  }

  function setBrandAssets(fullLogoUrl?: string, thumbnailLogoUrl?: string) {
    if (fullLogoUrl !== undefined) {
      clientFullLogoUrl.value = fullLogoUrl;
      localStorage.setItem("clientFullLogoUrl", clientFullLogoUrl.value);
    }
    if (thumbnailLogoUrl !== undefined) {
      clientThumbnailLogoUrl.value = thumbnailLogoUrl;
      localStorage.setItem("clientThumbnailLogoUrl", clientThumbnailLogoUrl.value);
    }

    applyBrandAssets();
  }

  function setPrimaryColor(color: string) {
    const normalized = color.trim().toUpperCase();
    if (!HEX_COLOR_PATTERN.test(normalized)) {
      throw new Error("主题色必须是六位 HEX 颜色值");
    }

    primaryColor.value = normalized;
    localStorage.setItem(PRIMARY_COLOR_STORAGE_KEY, normalized);
    applyPrimaryColor();
  }

  function resetPrimaryColor() {
    setPrimaryColor(DEFAULT_PRIMARY_COLOR);
  }

  function applyPrimaryColor() {
    const root = document.documentElement;
    const foreground = resolveContrastColor(primaryColor.value);

    root.style.setProperty("--primary", primaryColor.value);
    root.style.setProperty("--primary-foreground", foreground);
    root.style.setProperty("--ring", primaryColor.value);
    root.style.setProperty("--sidebar-primary", primaryColor.value);
    root.style.setProperty("--sidebar-primary-foreground", foreground);
    root.style.setProperty(
      "--accent",
      `color-mix(in oklch, ${primaryColor.value} 12%, var(--background))`
    );
    root.style.setProperty(
      "--sidebar-accent",
      `color-mix(in oklch, ${primaryColor.value} 14%, var(--sidebar))`
    );
  }

  function applyAppearance() {
    applyPrimaryColor();
    applyBrandAssets();
  }

  function applyBrandAssets() {
    setFavicon(clientThumbnailLogoUrl.value || clientFullLogoUrl.value || "/favicon.ico");
  }

  function setFavicon(url: string) {
    const favicon = ensureFaviconElement();
    favicon.href = url;
    favicon.rel = "icon";

    const type = resolveFaviconType(url);
    if (type) {
      favicon.type = type;
    } else {
      favicon.removeAttribute("type");
    }
  }

  function ensureFaviconElement() {
    let favicon = document.getElementById("favicon") as HTMLLinkElement | null;
    if (!favicon) {
      favicon = document.createElement("link");
      favicon.id = "favicon";
      document.head.append(favicon);
    }

    document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]').forEach(link => {
      if (link !== favicon) link.remove();
    });

    return favicon;
  }

  function resolveFaviconType(url: string) {
    if (url.startsWith("data:image/svg+xml")) return "image/svg+xml";
    if (url.startsWith("data:image/png")) return "image/png";
    if (url.startsWith("data:image/x-icon") || url.startsWith("data:image/vnd.microsoft.icon")) return "image/x-icon";

    const pathname = new URL(url, window.location.origin).pathname.toLowerCase();
    if (pathname.endsWith(".svg")) return "image/svg+xml";
    if (pathname.endsWith(".png")) return "image/png";
    if (pathname.endsWith(".ico")) return "image/x-icon";
    if (pathname.endsWith(".jpg") || pathname.endsWith(".jpeg")) return "image/jpeg";
    if (pathname.endsWith(".webp")) return "image/webp";
    return "";
  }

  return {
    isDark,
    toggleDark,
    sidebarCollapsed,
    toggleSidebar,
    layoutMode,
    setLayoutMode,
    sidebarTheme,
    setSidebarTheme,
    primaryColor,
    setPrimaryColor,
    resetPrimaryColor,
    applyPrimaryColor,
    clientFullLogoUrl,
    clientThumbnailLogoUrl,
    setBrandAssets,
    applyBrandAssets,
    applyAppearance
  };
});

function readStoredLayoutMode(): AdminLayoutMode {
  const stored = localStorage.getItem(LAYOUT_MODE_STORAGE_KEY);
  if (!stored) return "sidebar";
  if (stored === "sidebar" || stored === "top") return stored;

  localStorage.removeItem(LAYOUT_MODE_STORAGE_KEY);
  return "sidebar";
}

function readStoredSidebarTheme(): AdminSidebarTheme {
  const stored = localStorage.getItem(SIDEBAR_THEME_STORAGE_KEY);
  if (!stored) return "dark";
  if (stored === "light" || stored === "dark") return stored;

  localStorage.removeItem(SIDEBAR_THEME_STORAGE_KEY);
  return "dark";
}

function readStoredPrimaryColor() {
  const stored = localStorage.getItem(PRIMARY_COLOR_STORAGE_KEY);
  if (!stored) return DEFAULT_PRIMARY_COLOR;

  const normalized = stored.trim().toUpperCase();
  if (!HEX_COLOR_PATTERN.test(normalized)) {
    localStorage.removeItem(PRIMARY_COLOR_STORAGE_KEY);
    return DEFAULT_PRIMARY_COLOR;
  }

  return normalized;
}

function resolveContrastColor(color: string) {
  const red = Number.parseInt(color.slice(1, 3), 16) / 255;
  const green = Number.parseInt(color.slice(3, 5), 16) / 255;
  const blue = Number.parseInt(color.slice(5, 7), 16) / 255;
  const luminance =
    0.2126 * toLinearColor(red) + 0.7152 * toLinearColor(green) + 0.0722 * toLinearColor(blue);
  const whiteContrast = 1.05 / (luminance + 0.05);
  const blackContrast = (luminance + 0.05) / 0.05;

  return whiteContrast >= blackContrast ? "#FFFFFF" : "#09090B";
}

function toLinearColor(value: number) {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}
