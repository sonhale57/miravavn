import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { isAdminAuthenticated } from "@/lib/auth";
import { errorResponse, getDb } from "@/lib/db";

export const runtime = "nodejs";

const extensions: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

function validImageBytes(type: string, bytes: Buffer) {
  if (type === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (type === "image/gif") return bytes.subarray(0, 3).toString("ascii") === "GIF";
  return type === "image/webp" && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
}

export async function POST(request: Request) {
  try {
    if (!(await isAdminAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 });
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 5 * 1024 * 1024 + 64 * 1024) {
      return Response.json({ error: "Image size must not exceed 5 MB." }, { status: 413 });
    }
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return Response.json({ error: "Select an image file." }, { status: 400 });
    const extension = extensions[file.type];
    if (!extension) {
      return Response.json({ error: "Only JPEG, PNG, WebP, and GIF images are supported." }, { status: 400 });
    }
    if (file.size < 1 || file.size > 5 * 1024 * 1024) {
      return Response.json({ error: "Image size must be between 1 byte and 5 MB." }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    if (!validImageBytes(file.type, bytes)) {
      return Response.json({ error: "The uploaded file does not match its image type." }, { status: 400 });
    }

    const filename = `${randomUUID()}${extension}`;
    const directory = join(process.cwd(), "public", "uploads");
    const db = getDb();
    await mkdir(directory, { recursive: true });
    const filePath = join(directory, filename);
    await writeFile(filePath, bytes, { flag: "wx" });
    let result;
    try {
      [result] = await db.execute(
        "INSERT INTO media (original_name, file_name, mime_type, file_size) VALUES (?, ?, ?, ?)",
        [file.name.slice(0, 255), filename, file.type, file.size],
      );
    } catch (error) {
      await unlink(filePath);
      throw error;
    }
    const id = (result as { insertId: number }).insertId;
    return Response.json(
      { id, original_name: file.name, file_name: filename, mime_type: file.type, file_size: file.size, url: `/uploads/${filename}` },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
