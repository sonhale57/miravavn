import { errorResponse, getDb } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const [settings] = await getDb().query(
      "SELECT `value` FROM settings WHERE `key` = 'site_identity' LIMIT 1",
    );
    const [faqs] = await getDb().query(
      "SELECT id, question, answer, language FROM faqs WHERE published = 1 ORDER BY sort_order, id",
    );
    const rows = settings as Array<{ value: Record<string, unknown> }>;
    return Response.json({
      identity: rows[0]?.value ?? null,
      faqs,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
