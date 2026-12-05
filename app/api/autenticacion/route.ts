import { NextRequest, NextResponse } from "next/server";
import { validarClavePanel } from "@/lib/proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const errorAcceso = validarClavePanel(req);
  if (errorAcceso) return errorAcceso;
  return NextResponse.json({autenticado: true}, {headers: {"Cache-Control": "no-store"}});
}
