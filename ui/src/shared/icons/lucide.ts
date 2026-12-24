import type { Component } from "vue";
import { markRaw } from "vue";
import * as LucideIcons from "lucide-vue-next";

export interface LucideIconOption {
  name: string;
  component: Component;
}

const legacyIconAliases: Record<string, string> = {
  Collection: "FolderTree",
  HelpFilled: "HelpCircle",
  HomeFilled: "House",
  Key: "KeyRound",
  Map: "MapPinned",
  MenuIcon: "Menu",
  MessageBox: "MessageSquare",
  Operation: "Settings",
  Setting: "Settings",
  Tools: "Wrench",
  User: "Users"
};

const excludedExports = new Set([
  "Icon",
  "LucideIcon",
  "createLucideIcon",
  "default",
  "icons"
]);

function isIconExport(name: string, value: unknown): value is Component {
  return /^[A-Z]/.test(name) && !name.endsWith("Icon") && !excludedExports.has(name) && typeof value === "function";
}

export const lucideIconOptions: LucideIconOption[] = Object.entries(LucideIcons)
  .filter(([name, component]) => isIconExport(name, component))
  .map(([name, component]) => ({
    name,
    component: markRaw(component as Component)
  }))
  .sort((left, right) => left.name.localeCompare(right.name));

export const lucideIconMap = Object.fromEntries(
  lucideIconOptions.map(option => [option.name, option.component])
) as Record<string, Component>;

export function resolveLucideIcon(name?: string) {
  if (!name) return undefined;
  return lucideIconMap[name] || lucideIconMap[legacyIconAliases[name] || ""];
}
