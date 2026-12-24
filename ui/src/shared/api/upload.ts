import { request } from "./request";

export interface UploadFileResult {
  id?: string;
  name?: string;
  path?: string;
  publicUrl?: string | null;
  fileUrl?: string;
  url?: string;
}

export async function uploadFile(data: FormData) {
  const result = await request<UploadFileResult>({
    url: "/files/upload",
    method: "POST",
    data
  });

  return {
    ...result,
    fileUrl: result.publicUrl || result.fileUrl || result.url || "",
    url: result.publicUrl || result.url || result.fileUrl || ""
  };
}

export const uploadImgNew = uploadFile;
export const uploadImg = uploadFile;
export const uploadVideo = uploadFile;
