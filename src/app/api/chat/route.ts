import { getDb, errorResponse } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { languageValue, requiredText } from "@/lib/validation";

export const runtime = "nodejs";

type KnowledgeHit = { title: string; content: string; source: string };

function searchTerms(message: string) {
  return [...new Set(message.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [])].slice(0, 8);
}

async function findInternalSources(message: string, language: "vi" | "en") {
  const terms = searchTerms(message);
  const db = getDb();
  const hits: KnowledgeHit[] = [];

  const [faqRows] = await db.query(
    `SELECT question AS title, answer AS content FROM faqs
     WHERE published = 1 AND language = ?${terms.length ? ` AND (${terms.map(() => "(question LIKE ? OR answer LIKE ?)").join(" OR ")})` : ""}
     ORDER BY sort_order LIMIT 4`,
    [language, ...terms.flatMap((term) => [`%${term}%`, `%${term}%`])],
  );
  for (const row of faqRows as Array<{ title: string; content: string }>) {
    hits.push({ ...row, source: "FAQ" });
  }

  const [docs] = await db.query(
    `SELECT title, content FROM knowledge_documents
     WHERE language = ?${terms.length ? ` AND (${terms.map(() => "(title LIKE ? OR content LIKE ?)").join(" OR ")})` : ""}
     ORDER BY updated_at DESC LIMIT 4`,
    [language, ...terms.flatMap((term) => [`%${term}%`, `%${term}%`])],
  );
  for (const row of docs as Array<{ title: string; content: string }>) {
    hits.push({ ...row, source: "Tài liệu nội bộ" });
  }

  const [posts] = await db.query(
    `SELECT title, CONCAT(excerpt, '\\n', body) AS content FROM posts
     WHERE status = 'published' AND language = ?${terms.length ? ` AND (${terms.map(() => "(title LIKE ? OR excerpt LIKE ? OR body LIKE ?)").join(" OR ")})` : ""}
     ORDER BY published_at DESC LIMIT 3`,
    [language, ...terms.flatMap((term) => [`%${term}%`, `%${term}%`, `%${term}%`])],
  );
  for (const row of posts as Array<{ title: string; content: string }>) {
    hits.push({ ...row, source: "Bài viết Mirava" });
  }
  return hits.slice(0, 8);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { message?: unknown; language?: unknown };
    const message = requiredText(body.message, "Message", 1200);
    const language = languageValue(body.language ?? "vi");
    const sources = await findInternalSources(message, language);
    const context = sources
      .map((source, index) => `[${index + 1}] ${source.source}: ${source.title}\n${source.content.slice(0, 1800)}`)
      .join("\n\n");

    let reply: string;
    if (process.env.OPENAI_API_KEY) {
      const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
      const aiResponse = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          temperature: 0.2,
          messages: [
            {
              role: "system",
              content: `Bạn là trợ lý Mirava. Chỉ trả lời dựa trên nội dung nội bộ được cung cấp; nếu thiếu dữ liệu, hãy nói rõ và đề nghị liên hệ chuyên viên. Không suy đoán chính sách, mức giá hay cam kết. Trả lời bằng ${language === "vi" ? "tiếng Việt" : "English"}.`,
            },
            { role: "user", content: `Câu hỏi: ${message}\n\nDữ liệu nội bộ:\n${context || "(Không tìm thấy tài liệu phù hợp)"}` },
          ],
        }),
      });
      if (!aiResponse.ok) {
        throw new ApiError("The AI service could not complete the request. Please try again.", 502);
      }
      const result = (await aiResponse.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      reply = result.choices?.[0]?.message?.content?.trim() || "";
      if (!reply) throw new ApiError("The AI service returned an empty response. Please try again.", 502);
    } else if (sources.length) {
      reply = language === "vi"
        ? `Theo thông tin nội bộ trong "${sources[0].title}": ${sources[0].content.slice(0, 600)}${sources[0].content.length > 600 ? "…" : ""}`
        : `According to the internal information in "${sources[0].title}": ${sources[0].content.slice(0, 600)}${sources[0].content.length > 600 ? "…" : ""}`;
    } else {
      reply = language === "vi"
        ? "Mình chưa tìm thấy thông tin phù hợp trong dữ liệu nội bộ. Bạn có thể hỏi về dịch vụ thành lập doanh nghiệp, SME hoặc đấu thầu, hoặc để lại số điện thoại để chuyên viên hỗ trợ."
        : "I could not find a relevant answer in Mirava's internal information. Please ask about startup, SME, or bidding services, or leave your phone number for a specialist.";
    }

    return Response.json({ reply, sources: sources.map(({ title, source }) => ({ title, source })) });
  } catch (error) {
    return errorResponse(error);
  }
}
