import { isAdminAuthenticated } from "@/lib/auth";
import { errorResponse, getDb } from "@/lib/db";
import { languageValue, optionalText, positiveId, requiredText } from "@/lib/validation";

export const runtime = "nodejs";

type Context = { params: Promise<{ resource: string }> };
type Resource = "identity" | "posts" | "faqs" | "knowledge" | "leads" | "media";
const resources = new Set<Resource>(["identity", "posts", "faqs", "knowledge", "leads", "media"]);

async function resourceFrom(context: Context): Promise<Resource | null> {
  const { resource } = await context.params;
  return resources.has(resource as Resource) ? (resource as Resource) : null;
}

export async function GET(_request: Request, context: Context) {
  try {
    if (!(await isAdminAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 });
    const resource = await resourceFrom(context);
    if (!resource) return Response.json({ error: "Unknown resource." }, { status: 404 });

    const db = getDb();
    if (resource === "identity") {
      const [rows] = await db.query("SELECT `value` FROM settings WHERE `key` = 'site_identity' LIMIT 1");
      return Response.json((rows as Array<{ value: unknown }>)[0]?.value ?? {});
    }
    const queries: Record<Exclude<Resource, "identity">, string> = {
      posts: "SELECT * FROM posts ORDER BY updated_at DESC",
      faqs: "SELECT * FROM faqs ORDER BY language, sort_order, id",
      knowledge: "SELECT * FROM knowledge_documents ORDER BY updated_at DESC",
      leads: "SELECT * FROM leads ORDER BY created_at DESC",
      media: "SELECT * FROM media ORDER BY created_at DESC",
    };
    const [rows] = await db.query(queries[resource]);
    return Response.json(rows);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    if (!(await isAdminAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 });
    const resource = await resourceFrom(context);
    if (!resource) return Response.json({ error: "Unknown resource." }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    const db = getDb();

    if (resource === "identity") {
      const identity = {
        name: requiredText(body.name, "Site name", 100),
        tagline: requiredText(body.tagline, "Tagline", 160),
        hotline: requiredText(body.hotline, "Hotline", 40),
        email: optionalText(body.email, "Email", 254),
      };
      if (identity.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity.email)) {
        return Response.json({ error: "Please enter a valid contact email." }, { status: 400 });
      }
      await db.execute(
        "INSERT INTO settings (`key`, `value`) VALUES ('site_identity', ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)",
        [JSON.stringify(identity)],
      );
      return Response.json(identity);
    }
    if (resource === "posts") {
      const title = requiredText(body.title, "Title", 240);
      const slug = requiredText(body.slug, "Slug", 255);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        return Response.json({ error: "Slug must use lowercase letters, numbers, and hyphens." }, { status: 400 });
      }
      const language = languageValue(body.language);
      const status = body.status === "published" ? "published" : "draft";
      const excerpt = requiredText(body.excerpt, "Excerpt", 2000);
      const bodyText = requiredText(body.body, "Article body", 100000);
      const cover = optionalText(body.cover_image, "Cover image", 500);
      await db.execute(
        `INSERT INTO posts (title, slug, excerpt, body, language, status, cover_image, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, IF(? = 'published', NOW(), NULL))`,
        [title, slug, excerpt, bodyText, language, status, cover, status],
      );
      return Response.json({ saved: true }, { status: 201 });
    }
    if (resource === "faqs") {
      const question = requiredText(body.question, "Question", 500);
      const answer = requiredText(body.answer, "Answer", 10000);
      const language = languageValue(body.language);
      const sortOrder = Number.isSafeInteger(body.sort_order) ? Number(body.sort_order) : 0;
      if (sortOrder < -2147483648 || sortOrder > 2147483647) {
        return Response.json({ error: "FAQ order is outside the supported range." }, { status: 400 });
      }
      const published = body.published === false || body.published === 0 ? 0 : 1;
      await db.execute(
        "INSERT INTO faqs (question, answer, language, sort_order, published) VALUES (?, ?, ?, ?, ?)",
        [question, answer, language, sortOrder, published],
      );
      return Response.json({ saved: true }, { status: 201 });
    }
    if (resource === "knowledge") {
      const title = requiredText(body.title, "Title", 240);
      const content = requiredText(body.content, "Content", 100000);
      const language = languageValue(body.language);
      await db.execute("INSERT INTO knowledge_documents (title, content, language) VALUES (?, ?, ?)", [
        title,
        content,
        language,
      ]);
      return Response.json({ saved: true }, { status: 201 });
    }
    return Response.json({ error: "This resource cannot be created here." }, { status: 405 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, context: Context) {
  try {
    if (!(await isAdminAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 });
    const resource = await resourceFrom(context);
    if (!resource) return Response.json({ error: "Unknown resource." }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    const id = positiveId(String(body.id ?? ""));
    const db = getDb();

    if (resource === "leads") {
      if (!["new", "contacted", "closed"].includes(String(body.status))) {
        return Response.json({ error: "Invalid lead status." }, { status: 400 });
      }
      const status = body.status as "new" | "contacted" | "closed";
      await db.execute("UPDATE leads SET status = ? WHERE id = ?", [status, id]);
    } else if (resource === "faqs") {
      if (typeof body.question === "string") {
        const question = requiredText(body.question, "Question", 500);
        const answer = requiredText(body.answer, "Answer", 10000);
        const language = languageValue(body.language);
        const sortOrder = Number.isSafeInteger(body.sort_order) ? Number(body.sort_order) : 0;
        if (sortOrder < -2147483648 || sortOrder > 2147483647) {
          return Response.json({ error: "FAQ order is outside the supported range." }, { status: 400 });
        }
        await db.execute(
          "UPDATE faqs SET question = ?, answer = ?, language = ?, sort_order = ?, published = ? WHERE id = ?",
          [question, answer, language, sortOrder, body.published ? 1 : 0, id],
        );
      } else {
        await db.execute("UPDATE faqs SET published = ? WHERE id = ?", [body.published ? 1 : 0, id]);
      }
    } else if (resource === "posts") {
      if (!["draft", "published"].includes(String(body.status))) {
        return Response.json({ error: "Invalid post status." }, { status: 400 });
      }
      const status = body.status as "draft" | "published";
      if (typeof body.title === "string") {
        const title = requiredText(body.title, "Title", 240);
        const slug = requiredText(body.slug, "Slug", 255);
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
          return Response.json({ error: "Slug must use lowercase letters, numbers, and hyphens." }, { status: 400 });
        }
        const language = languageValue(body.language);
        const excerpt = requiredText(body.excerpt, "Excerpt", 2000);
        const bodyText = requiredText(body.body, "Article body", 100000);
        const cover = optionalText(body.cover_image, "Cover image", 500);
        await db.execute(
          `UPDATE posts SET title = ?, slug = ?, excerpt = ?, body = ?, language = ?, status = ?,
           cover_image = ?, published_at = IF(? = 'published', COALESCE(published_at, NOW()), NULL)
           WHERE id = ?`,
          [title, slug, excerpt, bodyText, language, status, cover, status, id],
        );
      } else {
        await db.execute(
          "UPDATE posts SET status = ?, published_at = IF(? = 'published', COALESCE(published_at, NOW()), NULL) WHERE id = ?",
          [status, status, id],
        );
      }
    } else if (resource === "knowledge") {
      const title = requiredText(body.title, "Title", 240);
      const content = requiredText(body.content, "Content", 100000);
      const language = languageValue(body.language);
      await db.execute(
        "UPDATE knowledge_documents SET title = ?, content = ?, language = ? WHERE id = ?",
        [title, content, language, id],
      );
    } else {
      return Response.json({ error: "This resource cannot be updated here." }, { status: 405 });
    }
    return Response.json({ updated: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, context: Context) {
  try {
    if (!(await isAdminAuthenticated())) return Response.json({ error: "Unauthorized." }, { status: 401 });
    const resource = await resourceFrom(context);
    if (!resource || resource === "identity") {
      return Response.json({ error: "Unknown or non-deletable resource." }, { status: 404 });
    }
    const id = positiveId(new URL(request.url).searchParams.get("id") || "");
    const db = getDb();

    if (resource === "media") {
      const [rows] = await db.query("SELECT file_name FROM media WHERE id = ? LIMIT 1", [id]);
      const row = (rows as Array<{ file_name: string }>)[0];
      if (!row) return Response.json({ error: "Media not found." }, { status: 404 });
      if (!/^[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(row.file_name)) {
        return Response.json({ error: "Stored media filename is invalid." }, { status: 500 });
      }
      const { unlink } = await import("node:fs/promises");
      const { join } = await import("node:path");
      await unlink(join(process.cwd(), "public", "uploads", row.file_name));
      await db.execute("DELETE FROM media WHERE id = ?", [id]);
    } else {
      const tables: Partial<Record<Resource, string>> = {
        posts: "posts",
        faqs: "faqs",
        knowledge: "knowledge_documents",
        leads: "leads",
      };
      const table = tables[resource];
      if (!table) return Response.json({ error: "This resource cannot be deleted." }, { status: 405 });
      await db.execute(`DELETE FROM ${table} WHERE id = ?`, [id]);
    }
    return Response.json({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
