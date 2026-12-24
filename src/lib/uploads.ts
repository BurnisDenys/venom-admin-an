import { randomUUID } from "crypto";
import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";

const ALLOWED_MIME_TYPES = new Map<string, string>([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const UPLOADS_ROOT = path.join(process.cwd(), "public", "uploads");

export type UploadBucket = "doctors" | "certificates" | "blog" | "site" | "services";

function hasValidImageMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 12) return false;
  if (ext === ".jpg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === ".png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (ext === ".webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

export async function saveUploadedImage(file: File, bucket: UploadBucket): Promise<string> {
  const ext = ALLOWED_MIME_TYPES.get(file.type);
  if (!ext) {
    throw new Error("Дозволені лише зображення у форматі JPG, PNG або WebP.");
  }
  if (file.size === 0) {
    throw new Error("Завантажений файл порожній.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Розмір зображення не повинен перевищувати 5 МБ.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!hasValidImageMagicBytes(buffer, ext)) {
    throw new Error("Вміст файлу не відповідає формату зображення (JPG/PNG/WebP).");
  }

  const targetDir = path.join(UPLOADS_ROOT, bucket);
  await mkdir(targetDir, { recursive: true });

  const fileName = `${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
  const filePath = path.join(targetDir, fileName);
  await writeFile(filePath, buffer);

  return `/uploads/${bucket}/${fileName}`;
}

export async function deleteUploadedImage(publicUrl: string | null | undefined): Promise<void> {
  if (!publicUrl || !publicUrl.startsWith("/uploads/")) return;
  const relative = publicUrl.replace(/^\/uploads\//, "");
  const resolved = path.resolve(UPLOADS_ROOT, relative);
  if (!resolved.startsWith(UPLOADS_ROOT + path.sep)) return;
  try {
    await unlink(resolved);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("Failed to remove uploaded file:", resolved, err);
    }
  }
}
