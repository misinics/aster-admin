<script setup lang="ts">
import { onLaunch } from "@dcloudio/uni-app";
import { useAuthStore } from "@/store/auth";

onLaunch(() => {
  const authStore = useAuthStore();
  void authStore.bootstrap();
});
</script>

<style lang="scss"></style>
