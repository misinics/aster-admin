import type { Component } from "vue";

export type AdminId = string | number;
export type AdminFieldValue = string | number | boolean | null | undefined | Array<string | number | boolean>;
export type AdminFormModel = Record<string, unknown>;

export interface AdminOption {
  label: string;
  value: string | number | boolean;
  disabled?: boolean;
  children?: AdminOption[];
  [key: string]: unknown;
}

export type AdminSearchType = "input" | "number" | "select" | "datetime-local" | "datetime-range";

export interface AdminSearchConfig {
  type?: AdminSearchType;
  key?: string;
  startKey?: string;
  endKey?: string;
  label?: string;
  placeholder?: string;
  options?: AdminOption[];
  component?: Component;
  disabled?: boolean;
}

export interface AdminColumn<TData extends Record<string, unknown> = Record<string, unknown>> {
  type?: "selection";
  prop?: string;
  label?: string;
  width?: string;
  align?: "left" | "center" | "right";
  visible?: boolean;
  tableVisible?: boolean;
  selectable?: (row: TData) => boolean;
  search?: AdminSearchConfig;
  options?: AdminOption[];
  fieldNames?: {
    label: string;
    value: string;
    children?: string;
  };
  formatter?: (value: unknown, row: TData, index: number) => string | number;
}

export interface AdminPageResult<TData> {
  list: TData[];
  total: number;
}

export interface AdminPagination {
  page: number;
  pageSize: number;
}

export type AdminSearchModel = Record<string, string | number | boolean | null | undefined | Array<string | number>>;

export type AdminTableRequest<TData> = (params: Record<string, unknown>) => Promise<AdminPageResult<TData> | TData[] | unknown>;

export type AdminDataCallback<TData> = (data: unknown) => AdminPageResult<TData>;

export type AdminFormFieldType = "input" | "password" | "number" | "datetime-local" | "textarea" | "select" | "checkbox-group" | "custom";

export interface AdminFormRule<TModel extends object = AdminFormModel> {
  required?: boolean | ((model: TModel) => boolean);
  message?: string;
  pattern?: RegExp;
  validator?: (value: unknown, model: TModel) => boolean | string | Promise<boolean | string>;
}

export interface AdminFormField<TModel extends object = AdminFormModel> {
  prop: keyof TModel & string;
  label: string;
  type?: AdminFormFieldType;
  placeholder?: string;
  description?: string;
  options?: AdminOption[];
  component?: Component;
  componentProps?: Record<string, unknown> | ((model: TModel) => Record<string, unknown>);
  disabled?: boolean | ((model: TModel) => boolean);
  visible?: boolean | ((model: TModel) => boolean);
  span?: 1 | 2;
  required?: boolean | ((model: TModel) => boolean);
  requiredMessage?: string;
  rules?: AdminFormRule<TModel>[];
  transform?: (value: unknown, model: TModel) => unknown;
}
