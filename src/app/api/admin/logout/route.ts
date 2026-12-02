import { adminCookie } from "@/lib/auth";

export async function POST() {
  const response = Response.json({ authenticated: false });
  response.headers.append(
    "Set-Cookie",
    `${adminCookie.name}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
  );
  return response;
}
