import type { UploadFileResult } from "@/shared/api/upload";

export type UploadStatus = "ready" | "uploading" | "success" | "error";

export interface UploadUserFile {
  name: string;
  url?: string;
  status?: UploadStatus;
  size?: number;
  raw?: File;
}

export type UploadApi = (params: FormData) => Promise<UploadFileResult | { data?: UploadFileResult }>;

export type ImageMimeType = "image/jpeg" | "image/png" | "image/gif" | "image/webp" | string;
