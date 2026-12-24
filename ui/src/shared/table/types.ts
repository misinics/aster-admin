import type { ColumnDef } from "@tanstack/vue-table";

export type AdminColumn<TData> = ColumnDef<TData, unknown> & {
  meta?: {
    label?: string;
    width?: string;
    align?: "left" | "center" | "right";
  };
};
