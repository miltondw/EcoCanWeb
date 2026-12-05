import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

type Method = "GET" | "POST";

function mismoValor(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function validarClavePanel(req: NextRequest): NextResponse | null {
  const clavePanel = process.env.ECOCAN_APP_PASSWORD;
  if (!clavePanel) {
    return NextResponse.json(
      {error: "El acceso al panel no está configurado. Define ECOCAN_APP_PASSWORD en .env.local y reinicia la aplicación."},
      {status: 500},
    );
  }
  const claveUsuario = req.headers.get("X-EcoCan-Panel") ?? "";
  if (!mismoValor(claveUsuario, clavePanel)) {
    return NextResponse.json({error: "La contraseña no coincide. Comprueba la clave del panel e inténtalo de nuevo."}, {status: 401});
  }
  return null;
}

export async function dispositivo(
  req: NextRequest,
  ruta: "/status" | "/config" | "/dispensar" | "/prueba" | "/reiniciar",
  metodo: Method,
): Promise<NextResponse> {
  const errorAcceso = validarClavePanel(req);
  if (errorAcceso) return errorAcceso;

  const url = process.env.ECOCAN_DEVICE_URL?.replace(/\/+$/, "");
  const dispositivoClave = process.env.ECOCAN_DEVICE_KEY;
  if (!url || !dispositivoClave) {
    return NextResponse.json({error: "Faltan variables ECOCAN_DEVICE_URL o ECOCAN_DEVICE_KEY"}, {status: 500});
  }

  try {
    let body: string | undefined;
    if (metodo === "POST" && ruta === "/config") {
      const data = (await req.json()) as Record<string, unknown>;
      const params = new URLSearchParams();
      for (const [k, v] of Object.entries(data)) {
        if (typeof v !== "number" || !Number.isFinite(v)) {
          return NextResponse.json({error: "Configuración no numérica"}, {status: 400});
        }
        params.set(k, String(v));
      }
      body = params.toString();
    }

    // El navegador SOLO consulta a Next.js, nunca conoce la clave del ESP32.
    const respuesta = await fetch(url + ruta, {
      method: metodo,
      headers: {
        "X-EcoCan-Key": dispositivoClave,
        ...(metodo === "POST" ? {"Content-Type": "application/x-www-form-urlencoded"} : {}),
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const texto = await respuesta.text();
    // Solo pasamos JSON válido de la API del ESP32.
    let datos: unknown;
    try { datos = JSON.parse(texto); }
    catch { throw new Error("El ESP32 no devolvió JSON válido"); }
    return NextResponse.json(datos, {status: respuesta.status, headers: {"Cache-Control": "no-store"}});
  } catch (err) {
    const detalle = err instanceof Error ? err.message : "Falla de comunicación";
    return NextResponse.json({error: "No se pudo contactar el ESP32", detalle}, {status: 502});
  }
}
