import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function autorizado(header: string | null, senha: string): boolean {
  if (!header?.startsWith("Basic ")) return false;
  try {
    const decodificado = atob(header.slice(6));
    const i = decodificado.indexOf(":");
    return i >= 0 && decodificado.slice(i + 1) === senha;
  } catch {
    return false;
  }
}

export function proxy(request: NextRequest) {
  const senha = process.env.SITE_PASSWORD;
  if (!senha || autorizado(request.headers.get("authorization"), senha)) return NextResponse.next();
  return new NextResponse("Autenticação necessária", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="my news", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|manifest.webmanifest).*)"],
};
