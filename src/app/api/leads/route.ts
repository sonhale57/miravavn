import { getDb, errorResponse } from "@/lib/db";
import { optionalText, requiredText } from "@/lib/validation";

export const runtime = "nodejs";

const services = new Set(["startup", "sme", "bidding"]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    if (typeof body.website === "string" && body.website) {
      return Response.json({ received: true });
    }

    const name = requiredText(body.name, "Name", 160);
    const phone = requiredText(body.phone, "Phone", 40);
    const email = optionalText(body.email, "Email", 254);
    const service = requiredText(body.service, "Service", 40);
    const message = optionalText(body.message, "Message", 4000);
    if (!services.has(service)) {
      return Response.json({ error: "Please choose a valid service." }, { status: 400 });
    }
    if (!/^[+()\d\s.-]{7,40}$/.test(phone)) {
      return Response.json({ error: "Please enter a valid phone number." }, { status: 400 });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    await getDb().execute(
      "INSERT INTO leads (name, phone, email, service, message) VALUES (?, ?, ?, ?, ?)",
      [name, phone, email, service, message],
    );
    return Response.json({ received: true }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
