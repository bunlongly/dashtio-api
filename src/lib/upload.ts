import fs from "fs";
import path from "path";
import { env } from "@/config/env";
import { uploadToS3, deleteFromS3 } from "@/lib/s3-upload";

const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export const uploadFile = async (
  buffer:   Buffer,
  key:      string,
  mimeType: string
): Promise<string> => {
  if (env.STORAGE === "s3") {
    return uploadToS3(buffer, key, mimeType);
  }

  // Local: key acts as relative path (e.g. "shops/uuid.jpg")
  const dest = path.join(UPLOADS_DIR, key);
  ensureDir(path.dirname(dest));
  fs.writeFileSync(dest, buffer);
  return `/uploads/${key}`;
};

export const deleteFile = async (url: string): Promise<void> => {
  if (env.STORAGE === "s3") {
    const key = url.split(".amazonaws.com/")[1] ?? "";
    if (key) return deleteFromS3(key);
    return;
  }

  // Local: url is like "/uploads/shops/uuid.jpg"
  const rel = url.replace(/^\/uploads\//, "");
  const dest = path.join(UPLOADS_DIR, rel);
  if (fs.existsSync(dest)) fs.unlinkSync(dest);
};

/** Extract storage key from URL — works for both local and S3 URLs */
export const keyFromFileUrl = (url: string): string => {
  if (url.includes(".amazonaws.com/")) return url.split(".amazonaws.com/")[1] ?? "";
  return url.replace(/^\/uploads\//, "");
};
