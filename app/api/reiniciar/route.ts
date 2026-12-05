import { NextRequest } from "next/server";
import { dispositivo } from "@/lib/proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  return dispositivo(req, "/reiniciar", "POST");
}
