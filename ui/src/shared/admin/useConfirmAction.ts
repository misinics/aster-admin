import { toast } from "vue-sonner";
import { requestAdminConfirm, type AdminConfirmVariant } from "./confirm";

interface ConfirmActionOptions {
  title?: string;
  message: string;
  successMessage?: string;
  variant?: AdminConfirmVariant;
  action: () => Promise<unknown>;
}

export async function useConfirmAction(options: ConfirmActionOptions) {
  const confirmed = await requestAdminConfirm({
    title: options.title,
    message: options.message,
    variant: options.variant
  });

  if (!confirmed) return false;

  await options.action();

  if (options.successMessage) {
    toast.success(options.successMessage);
  }

  return true;
}
