import { presetUni } from "@uni-helper/unocss-preset-uni";
import { presetLegacyCompat } from "@unocss/preset-legacy-compat";
import { defineConfig, transformerDirectives, transformerVariantGroup } from "unocss";

export default defineConfig({
  presets: [
    presetUni({ attributify: false }),
    presetLegacyCompat({
      commaStyleColorFunction: true,
      legacyColorSpace: true,
    }),
  ],
  transformers: [transformerDirectives(), transformerVariantGroup()],
  shortcuts: {
    center: "flex items-center justify-center",
    "page-shell": "min-h-100vh bg-[#f5f7fb] px-32rpx py-40rpx text-[#101828]",
    "panel-card": "rounded-24rpx bg-white p-32rpx shadow-[0_16rpx_48rpx_rgba(16,24,40,0.08)]",
    "primary-btn": "center h-88rpx rounded-16rpx bg-[#0f172a] text-30rpx font-600 text-white",
    "ghost-btn": "center h-80rpx rounded-16rpx border border-[#d0d5dd] bg-white text-28rpx font-600 text-[#344054]",
  },
  rules: [
    ["pt-safe", { "padding-top": "env(safe-area-inset-top)" }],
    ["pb-safe", { "padding-bottom": "env(safe-area-inset-bottom)" }],
  ],
});
