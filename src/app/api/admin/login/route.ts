import { adminCookie, createAdminToken, verifyAdminCredentials } from "@/lib/auth";
import { errorResponse } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: unknown; password?: unknown };
    if (typeof body.email !== "string" || typeof body.password !== "string") {
      return Response.json({ error: "Email and password are required." }, { status: 400 });
    }

    if (!verifyAdminCredentials(body.email.trim(), body.password)) {
      return Response.json({ error: "Thông tin đăng nhập không chính xác." }, { status: 401 });
    }

    const token = createAdminToken(body.email.trim().toLowerCase());
    const response = Response.json({ authenticated: true });
    response.headers.append(
      "Set-Cookie",
      `${adminCookie.name}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${adminCookie.maxAge}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
    );
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
