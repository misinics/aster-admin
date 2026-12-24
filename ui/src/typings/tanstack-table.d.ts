import type { RowData } from "@tanstack/vue-table";

declare module "@tanstack/vue-table" {
  interface ColumnMeta<TData extends RowData, TValue> {
    label?: string;
    width?: string;
    align?: "left" | "center" | "right";
  }
}
