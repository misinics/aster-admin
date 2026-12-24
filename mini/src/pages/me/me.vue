<script setup lang="ts">
import { computed } from "vue";
import { useAuthStore } from "@/store/auth";

const authStore = useAuthStore();
const displayName = computed(() => authStore.user?.nickname || "微信用户");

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

async function handleLogout() {
  await authStore.logout();
  uni.showToast({ title: "已退出", icon: "none" });
}
</script>

<template>
  <view class="page-shell pt-safe">
    <view class="panel-card">
      <view class="center h-120rpx w-120rpx rounded-full bg-[#0f172a] text-44rpx font-700 text-white">
        {{ displayName.slice(0, 1) }}
      </view>
      <view class="mt-24rpx text-40rpx font-700 text-[#0f172a]">
        {{ displayName }}
      </view>
      <view class="mt-10rpx text-24rpx text-[#667085]">
        {{ authStore.loggedIn ? "已完成微信登录" : "暂未登录" }}
      </view>
    </view>

    <view v-if="authStore.user" class="mt-28rpx panel-card">
      <view class="flex justify-between py-18rpx text-28rpx">
        <text class="text-[#667085]">用户 ID</text>
        <text class="max-w-420rpx truncate text-[#101828]">{{ authStore.user.id }}</text>
      </view>
      <view class="flex justify-between py-18rpx text-28rpx">
        <text class="text-[#667085]">OpenID</text>
        <text class="max-w-420rpx truncate text-[#101828]">{{ authStore.user.openId }}</text>
      </view>
      <view class="flex justify-between py-18rpx text-28rpx">
        <text class="text-[#667085]">状态</text>
        <text class="text-[#101828]">{{ authStore.user.status }}</text>
      </view>
    </view>

    <button v-if="!authStore.loggedIn" class="primary-btn mt-32rpx" @click="handleLogin">
      微信一键登录
    </button>
    <button v-else class="ghost-btn mt-32rpx" @click="handleLogout">
      退出登录
    </button>
  </view>
</template>
