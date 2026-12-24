import { shallowRef } from "vue";

export type AdminConfirmVariant = "default" | "destructive";

export interface AdminConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: AdminConfirmVariant;
}

export interface AdminConfirmState {
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  variant: AdminConfirmVariant;
}

export const adminConfirmState = shallowRef<AdminConfirmState | null>(null);

let activeResolver: ((confirmed: boolean) => void) | undefined;

function inferVariant(options: AdminConfirmOptions): AdminConfirmVariant {
  const text = `${options.title ?? ""}${options.message}`;
  return /删除|移除|禁用|停用/.test(text) ? "destructive" : "default";
}

export function requestAdminConfirm(options: AdminConfirmOptions) {
  activeResolver?.(false);

  adminConfirmState.value = {
    title: options.title || "操作确认",
    message: options.message,
    confirmText: options.confirmText || "确定",
    cancelText: options.cancelText || "取消",
    variant: options.variant || inferVariant(options)
  };

  return new Promise<boolean>(resolve => {
    activeResolver = resolve;
  });
}

export function resolveAdminConfirm(confirmed: boolean) {
  activeResolver?.(confirmed);
  activeResolver = undefined;
  adminConfirmState.value = null;
}
