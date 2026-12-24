import { toast } from "vue-sonner";
import { uploadFile } from "@/shared/api/upload";
import type { UploadFileResult } from "@/shared/api/upload";
import type { UploadApi, UploadUserFile } from "./types";

export function fileToUploadItem(file: File, url?: string): UploadUserFile {
  return {
    name: file.name,
    size: file.size,
    status: url ? "success" : "ready",
    url,
    raw: file
  };
}

export function urlToUploadItem(url: string): UploadUserFile {
  return {
    name: url.split("/").pop() || "file",
    status: "success",
    url
  };
}

export function normalizeUploadList(value: UploadUserFile[] | string[] = []) {
  if (!value.length) return [];
  if (typeof value[0] === "string") return (value as string[]).map(urlToUploadItem);
  return [...(value as UploadUserFile[])];
}

export function resolveUploadUrl(response: Awaited<ReturnType<UploadApi>>) {
  const payload: UploadFileResult = hasUploadData(response) ? response.data ?? {} : response;
  return payload.url || payload.fileUrl || "";
}

function hasUploadData(response: UploadFileResult | { data?: UploadFileResult }): response is { data?: UploadFileResult } {
  return "data" in response;
}

export async function uploadToServer(file: File, api: UploadApi = uploadFile) {
  const formData = new FormData();
  formData.append("file", file);
  return resolveUploadUrl(await api(formData));
}

export function validateUploadFile(file: File, fileType: string[], fileSize: number, label: string) {
  const fileSizeValid = file.size / 1024 / 1024 <= fileSize;
  const fileName = file.name.toLowerCase();
  const fileTypeValid = fileType.some(type => {
    const normalizedType = type.toLowerCase();
    return normalizedType.startsWith(".")
      ? fileName.endsWith(normalizedType)
      : normalizedType === file.type.toLowerCase();
  });

  if (!fileTypeValid) {
    toast.warning(`上传${label}不符合所需的格式！`);
    return false;
  }

  if (!fileSizeValid) {
    toast.warning(`上传${label}大小不能超过 ${fileSize}M！`);
    return false;
  }

  return true;
}
