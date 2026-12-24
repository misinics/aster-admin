<script setup lang="ts">
import { computed } from "vue";
import { useAuthStore } from "@/store/auth";

const authStore = useAuthStore();
const title = computed(() => import.meta.env.VITE_APP_TITLE || "Aster Admin");

async function handleLogin() {
  try {
    await authStore.login();
    uni.showToast({ title: "登录成功", icon: "success" });
  } catch (error) {
    uni.showToast({
      title: error instanceof Error ? error.message : "登录失败",
      icon: "none",
    });
  }
}
</script>

<template>
  <view class="page-shell pt-safe">
    <view class="mt-24rpx panel-card">
      <view class="text-26rpx text-[#667085]">微信小程序端</view>
      <view class="mt-16rpx text-52rpx font-700 leading-tight text-[#0f172a]">
        {{ title }}
      </view>
      <view class="mt-20rpx text-28rpx leading-44rpx text-[#475467]">
        当前小程序已接入后端统一认证能力，后续业务页面直接复用登录态和请求层。
      </view>
      <button
        v-if="!authStore.loggedIn"
        class="primary-btn mt-40rpx"
        :loading="authStore.loading"
        @click="handleLogin"
      >
        微信一键登录
      </button>
      <view v-else class="mt-40rpx rounded-16rpx bg-[#ecfdf3] px-24rpx py-20rpx text-28rpx text-[#027a48]">
        已登录，可以开始接入小程序业务功能。
      </view>
    </view>

    <view class="mt-28rpx grid grid-cols-2 gap-20rpx">
      <view class="panel-card">
        <view class="text-44rpx font-700 text-[#0f172a]">Auth</view>
        <view class="mt-12rpx text-24rpx text-[#667085]">JWT + Refresh</view>
      </view>
      <view class="panel-card">
        <view class="text-44rpx font-700 text-[#0f172a]">API</view>
        <view class="mt-12rpx text-24rpx text-[#667085]">/api/v1</view>
      </view>
    </view>
  </view>
</template>
