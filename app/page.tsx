"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Estado = {
  conectado: boolean;
  ip: string;
  modoWifi: string;
  totalObjetos: number;
  objetosEnCiclo: number;
  objetosPorRacion: number;
  racionesAuto: number;
  racionesManual: number;
  racionesPendientes: number;
  sensorDetecta: boolean;
  servoOcupado: boolean;
  distanciaComidaCm: number | null;
  distanciaBotellasCm: number | null;
  nivelComidaPct: number | null;
  nivelBotellasPct: number | null;
  cerradoUs: number;
  abiertoUs: number;
  pasoUs: number;
  demoraPasoMs: number;
  mantenerAbiertoMs: number;
  comidaVacioCm: number;
  comidaLlenoCm: number;
  botellasVacioCm: number;
  botellasLlenoCm: number;
  ultimoEvento: string;
};

type Ajustes = Pick<Estado,
  "cerradoUs" | "abiertoUs" | "pasoUs" | "demoraPasoMs" | "mantenerAbiertoMs" |
  "comidaVacioCm" | "comidaLlenoCm" | "botellasVacioCm" | "botellasLlenoCm"
>;

const ajustesIniciales: Ajustes = {
  cerradoUs: 600, abiertoUs: 1100, pasoUs: 10,
  demoraPasoMs: 15, mantenerAbiertoMs: 700,
  comidaVacioCm: 35, comidaLlenoCm: 8,
  botellasVacioCm: 55, botellasLlenoCm: 12,
};

function numero(n: number | null, unidad = ""): string {
  return n === null ? "Sin lectura" : `${n.toFixed(1)}${unidad}`;
}

function Nivel({titulo, porcentaje, distancia, icono}: {
  titulo: string; porcentaje: number | null; distancia: number | null; icono: string;
}) {
  const pct = Math.max(0, Math.min(100, porcentaje ?? 0));
  return <div className="nivel">
    <div className="nivelTitulo"><span className="nivelIcono">{icono}</span><strong>{titulo}</strong><b>{porcentaje === null ? "—" : `${Math.round(pct)}%`}</b></div>
    <div className="barra"><div style={{width: `${pct}%`}} /></div>
    <p>Distancia medida: <strong>{numero(distancia, " cm")}</strong></p>
    <small>Estimación orientativa, no una medición exacta en kg o cantidad de botellas.</small>
  </div>;
}

function Campo({titulo, valor, min, max, paso = 1, descripcion, cambiar}: {
  titulo: string; valor: number; min: number; max: number; paso?: number;
  descripcion: string; cambiar: (n: number) => void;
}) {
  return <label className="campo">
    <span className="campoEtiqueta">{titulo} <strong>{valor}</strong></span>
    <input type="range" min={min} max={max} step={paso} value={valor}
      onChange={ev => cambiar(Number(ev.target.value))}/>
    <small>{descripcion}</small>
  </label>;
}

export default function Page() {
  const [inputClave, setInputClave] = useState("");
  const [clave, setClave] = useState("");
  const [estado, setEstado] = useState<Estado | null>(null);
  const [ajustes, setAjustes] = useState<Ajustes>(ajustesIniciales);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const listoAjustes = useRef(false);

  const solicitar = useCallback(async (ruta: string, metodo: "GET"|"POST" = "GET", data?: object) => {
    const respuesta = await fetch(`/api/${ruta}`, {
      method: metodo,
      headers: {
        "X-EcoCan-Panel": clave,
        ...(data ? {"Content-Type": "application/json"} : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
      cache: "no-store",
    });
    const json = await respuesta.json();
    if (!respuesta.ok) throw new Error(json.error || "Falló la operación");
    return json;
  }, [clave]);

  const actualizar = useCallback(async () => {
    try {
      const d: Estado = await solicitar("estado");
      setEstado(d);
      setError("");
      if (!listoAjustes.current) {
        setAjustes({
          cerradoUs: d.cerradoUs, abiertoUs: d.abiertoUs, pasoUs: d.pasoUs,
          demoraPasoMs: d.demoraPasoMs, mantenerAbiertoMs: d.mantenerAbiertoMs,
          comidaVacioCm: d.comidaVacioCm, comidaLlenoCm: d.comidaLlenoCm,
          botellasVacioCm: d.botellasVacioCm, botellasLlenoCm: d.botellasLlenoCm,
        });
        listoAjustes.current = true;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sin conexión");
    }
  }, [solicitar]);

  useEffect(() => {
    if (!clave) return;
    void actualizar();
    const timer = window.setInterval(() => void actualizar(), 2200);
    return () => window.clearInterval(timer);
  }, [clave, actualizar]);

  async function ejecutar(ruta: string, data?: object) {
    setOcupado(true);
    setError("");
    setMensaje("");
    try {
      const respuesta = await solicitar(ruta, "POST", data);
      setMensaje(respuesta.mensaje || "Orden recibida");
      await actualizar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Operación fallida");
    } finally { setOcupado(false); }
  }

  function cambiar<K extends keyof Ajustes>(claveAjuste: K, v: number) {
    setAjustes(s => ({...s, [claveAjuste]: v}));
  }

  if (!clave) return <main className="loginWrap">
    <section className="loginCard">
      <div className="logotipo">♻ <span>EcoCan</span></div>
      <p>Fase 2 · Control local de reciclaje y alimentación</p>
      <h1>Tu proyecto, conectado.</h1>
      <p>Introduce la contraseña del panel indicada en <code>.env.local</code>.</p>
      <form onSubmit={ev => {ev.preventDefault(); listoAjustes.current=false; setClave(inputClave); }}>
        <input type="password" autoComplete="off" placeholder="Contraseña del panel" value={inputClave} onChange={ev=>setInputClave(ev.target.value)} required />
        <button type="submit">Entrar al panel →</button>
      </form>
      <small>Prototipo para usar únicamente en una red local de confianza.</small>
    </section>
  </main>;

  return <main className="contenedor">
    <header className="cabecera">
      <div><div className="logotipo">♻ <span>EcoCan</span></div><p>Panel de control · Fase 2</p></div>
      <div className="cabeceraDerecha"><span className={`estadoPill ${estado ? "online" : "offline"}`}>{estado ? "● ESP32 conectado" : "○ Sin conexión"}</span>
        <button className="btnSecundario" onClick={()=>{setClave("");setEstado(null);setMensaje("");}}>Salir</button></div>
    </header>
    <section className="introduccion"><div><h1>Centro de control</h1><p>Monitorea los sensores y calibra la dispensación desde el mismo lugar.</p></div><span className="codigo">{estado ? `ESP32: ${estado.ip} · ${estado.modoWifi}` : "Buscando dispositivo…"}</span></section>
    {error && <div role="alert" className="alerta error">⚠ {error}</div>}
    {mensaje && <div role="status" className="alerta exito">✓ {mensaje}</div>}

    <section className="tarjetas">
      <div className="tarjeta"><span>OBJETOS DETECTADOS</span><strong>{estado?.totalObjetos ?? "—"}</strong><small>Presencia detectada, no PET validado</small></div>
      <div className="tarjeta"><span>PROGRESO HACIA RACIÓN</span><strong>{estado ? `${estado.objetosEnCiclo} / ${estado.objetosPorRacion}` : "—"}</strong><small>{estado?.racionesPendientes ?? 0} ciclos automáticos pendientes</small></div>
      <div className="tarjeta"><span>RACIONES AUTOMÁTICAS</span><strong>{estado?.racionesAuto ?? "—"}</strong><small>Por cada 3 detecciones</small></div>
      <div className="tarjeta"><span>RACIONES MANUALES</span><strong>{estado?.racionesManual ?? "—"}</strong><small>Desde este panel</small></div>
    </section>

    <section className="dosColumnas">
      <div className="panel"><h2>Estado de los depósitos</h2><p className="ayuda">Lecturas ultrasónicas actualizadas periódicamente.</p>
        <Nivel titulo="Alimento disponible" porcentaje={estado?.nivelComidaPct ?? null} distancia={estado?.distanciaComidaCm ?? null} icono="🥣" />
        <Nivel titulo="Contenedor de botellas" porcentaje={estado?.nivelBotellasPct ?? null} distancia={estado?.distanciaBotellasCm ?? null} icono="♻" />
      </div>
      <div className="panel"><h2>Control del dosificador</h2><p className="ayuda">HS-311 conectado al GPIO 18</p>
        <div className="estadoMotor"><span>Sensor infrarrojo</span><strong>{estado?.sensorDetecta ? "Objeto presente" : "Libre"}</strong></div>
        <div className="estadoMotor"><span>Servomotor</span><strong>{estado?.servoOcupado ? "En movimiento" : "En reposo"}</strong></div>
        <div className="acciones">
          <button disabled={!estado || ocupado || estado.servoOcupado} onClick={()=>void ejecutar("dispensar")}>Dispensar manualmente</button>
          <button className="btnSecundario" disabled={!estado || ocupado || estado.servoOcupado} onClick={()=>void ejecutar("prueba")}>Probar abrir y cerrar</button>
        </div>
        <div className="evento"><small>ÚLTIMO EVENTO</small><p>{estado?.ultimoEvento || "—"}</p></div>
      </div>
    </section>

    <section className="panel calibracion"><div className="fila"><div><h2>Calibración del servomotor</h2><p className="ayuda">Guarda antes de probar. Haz los primeros ajustes sin croquetas y con brazo libre.</p></div></div>
      <div className="rejillaConfig">
        <Campo titulo="Posición cerrada · µs" valor={ajustes.cerradoUs} min={600} max={2400} paso={10} descripcion="Pulso de la posición de reposo" cambiar={n=>cambiar("cerradoUs",n)}/>
        <Campo titulo="Posición abierta · µs" valor={ajustes.abiertoUs} min={600} max={2400} paso={10} descripcion="Evita golpear topes mecánicos" cambiar={n=>cambiar("abiertoUs",n)}/>
        <Campo titulo="Paso · µs" valor={ajustes.pasoUs} min={2} max={30} descripcion="Más paso = movimiento más rápido" cambiar={n=>cambiar("pasoUs",n)}/>
        <Campo titulo="Pausa entre pasos · ms" valor={ajustes.demoraPasoMs} min={15} max={50} descripcion="Menor pausa = barrido más rápido" cambiar={n=>cambiar("demoraPasoMs",n)}/>
        <Campo titulo="Tiempo de apertura · ms" valor={ajustes.mantenerAbiertoMs} min={300} max={3000} paso={100} descripcion="Tiempo que permanece en posición abierta" cambiar={n=>cambiar("mantenerAbiertoMs",n)}/>
      </div>
      <h3>Calibración de niveles por distancia (cm)</h3><p className="ayuda">Mide desde el sensor hasta la superficie cuando esté vacío y cuando esté lleno. Distancia menor equivale a depósito más lleno.</p>
      <div className="rejillaConfig">
        <Campo titulo="Comida vacío · cm" valor={ajustes.comidaVacioCm} min={5} max={200} descripcion="Distancia hacia el fondo vacío" cambiar={n=>cambiar("comidaVacioCm",n)}/>
        <Campo titulo="Comida lleno · cm" valor={ajustes.comidaLlenoCm} min={2} max={190} descripcion="Distancia al nivel máximo previsto" cambiar={n=>cambiar("comidaLlenoCm",n)}/>
        <Campo titulo="Botellas vacío · cm" valor={ajustes.botellasVacioCm} min={5} max={250} descripcion="Distancia hacia el fondo vacío" cambiar={n=>cambiar("botellasVacioCm",n)}/>
        <Campo titulo="Botellas lleno · cm" valor={ajustes.botellasLlenoCm} min={2} max={240} descripcion="Distancia al nivel máximo previsto" cambiar={n=>cambiar("botellasLlenoCm",n)}/>
      </div>
      <div className="acciones accionesFinales"><button disabled={!estado || ocupado || estado.servoOcupado} onClick={()=>void ejecutar("configuracion", ajustes)}>Guardar calibración en ESP32</button>
        <button className="btnPeligro" disabled={!estado || ocupado || estado.servoOcupado} onClick={()=>{if(window.confirm("¿Borrar todos los contadores del ESP32?")) void ejecutar("reiniciar");}}>Reiniciar contadores</button></div>
    </section>
    <footer>EcoCan · Prototipo local · El FC-51 no distingue materiales. Las lecturas de nivel son aproximadas. El servo no confirma físicamente que salió comida.</footer>
  </main>;
}
