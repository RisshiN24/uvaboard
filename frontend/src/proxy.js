import { NextResponse } from "next/server";

export function proxy(request) {
  const backend = new URL(process.env.API_URL || "http://127.0.0.1:8000");
  const path = request.nextUrl.pathname.slice("/api".length);
  backend.pathname = `${backend.pathname.replace(/\/$/, "")}${path}`;
  backend.search = request.nextUrl.search;
  return NextResponse.rewrite(backend);
}

export const config = {
  matcher: "/api/:path*",
};
