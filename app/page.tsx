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

type Notificacion = { titulo: string; detalle: string; hora: string; tipo: "info" | "alerta" };
type Seccion = "inicio" | "estadisticas" | "configuracion";

const ajustesIniciales: Ajustes = {
  cerradoUs: 600, abiertoUs: 1100, pasoUs: 10,
  demoraPasoMs: 15, mantenerAbiertoMs: 700,
  comidaVacioCm: 35, comidaLlenoCm: 8,
  botellasVacioCm: 55, botellasLlenoCm: 12,
};

const barrasDemo = [
  { dia: "Lun", valor: 42 }, { dia: "Mar", valor: 58 }, { dia: "Mié", valor: 49 },
  { dia: "Jue", valor: 72 }, { dia: "Vie", valor: 63 }, { dia: "Sáb", valor: 84 },
  { dia: "Dom", valor: 68 },
];

function estadoDemo(tick: number): Estado {
  const incremento = Math.floor(tick / 20);
  return {
    conectado: true, ip: "192.168.1.120", modoWifi: "Wi-Fi local",
    totalObjetos: 148 + incremento, objetosEnCiclo: tick % 3, objetosPorRacion: 3,
    racionesAuto: 42 + incremento, racionesManual: 8, racionesPendientes: 0,
    sensorDetecta: tick % 8 === 3, servoOcupado: false,
    distanciaComidaCm: 14.2 + (tick % 4) * 0.2, distanciaBotellasCm: 21.6 + (tick % 5) * 0.3,
    nivelComidaPct: 72 - (tick % 6), nivelBotellasPct: 58 + (tick % 7),
    ...ajustesIniciales, ultimoEvento: "Sistema operativo · datos de demostración",
  };
}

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
  const [cargandoAcceso, setCargandoAcceso] = useState(false);
  const [errorAcceso, setErrorAcceso] = useState("");
  const [demo, setDemo] = useState(false);
  const [seccion, setSeccion] = useState<Seccion>("inicio");
  const [notificacionesAbiertas, setNotificacionesAbiertas] = useState(false);
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [tickDemo, setTickDemo] = useState(0);
  const listoAjustes = useRef(false);

  const solicitar = useCallback(async (ruta: string, metodo: "GET"|"POST" = "GET", data?: object, clavePanel = clave) => {
    const respuesta = await fetch(`/api/${ruta}`, {
      method: metodo,
      headers: {
        "X-EcoCan-Panel": clavePanel,
        ...(data ? {"Content-Type": "application/json"} : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
      cache: "no-store",
    });
    const json = await respuesta.json();
    if (!respuesta.ok) throw new Error(json.error || "No se pudo completar la solicitud.");
    return json;
  }, [clave]);

  async function entrarAlPanel(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    setCargandoAcceso(true);
    setErrorAcceso("");
    try {
      await solicitar("autenticacion", "GET", undefined, inputClave);
      listoAjustes.current = false;
      setDemo(false);
      setClave(inputClave);
      setInputClave("");
    } catch (e) {
      setErrorAcceso(e instanceof Error ? e.message : "No se pudo verificar el acceso.");
    } finally {
      setCargandoAcceso(false);
    }
  }

  function entrarEnDemo() {
    listoAjustes.current = false;
    setDemo(true);
    setClave("");
    setError("");
    setMensaje("");
    setErrorAcceso("");
    setTickDemo(0);
    setEstado(estadoDemo(0));
    setNotificaciones([
      { titulo: "Dispositivo conectado", detalle: "Conexión simulada para recorrer el panel.", hora: "Ahora", tipo: "info" },
      { titulo: "Nivel de alimento estable", detalle: "El depósito de ejemplo está al 72%.", hora: "Hace 2 min", tipo: "info" },
      { titulo: "Recolección en curso", detalle: "148 objetos detectados en esta demostración.", hora: "Hace 8 min", tipo: "alerta" },
    ]);
  }

  const actualizar = useCallback(async () => {
    if (demo) {
      setTickDemo(tick => {
        const siguiente = tick + 1;
        setEstado(estadoDemo(siguiente));
        return siguiente;
      });
      return;
    }
    if (!clave) return;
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
      setEstado(actual => actual ? { ...actual, conectado: false } : null);
    }
  }, [clave, demo, solicitar]);

  useEffect(() => {
    if (!clave && !demo) return;
    void actualizar();
    const timer = window.setInterval(() => void actualizar(), 2200);
    return () => window.clearInterval(timer);
  }, [clave, demo, actualizar]);

  async function ejecutar(ruta: string, data?: object) {
    setOcupado(true);
    setError("");
    setMensaje("");
    try {
      if (demo) {
        if (ruta === "dispensar") {
          setEstado(actual => actual ? { ...actual, racionesManual: actual.racionesManual + 1, ultimoEvento: "Ración de prueba dispensada" } : actual);
          setNotificaciones(actual => [{ titulo: "Dispensación de prueba", detalle: "Acción simulada; no se envió ninguna orden al ESP32.", hora: "Ahora", tipo: "info" as const }, ...actual].slice(0, 5));
          setMensaje("Acción simulada correctamente. No se envió ninguna orden al dispositivo.");
        } else if (ruta === "reiniciar") {
          setEstado(estadoDemo(0));
          setTickDemo(0);
          setMensaje("Los contadores de demostración se reiniciaron.");
        } else if (ruta === "configuracion") {
          setMensaje("Ajustes revisados en modo demostración. No se guardaron en el dispositivo.");
        } else {
          setMensaje("Prueba simulada. El servomotor físico no se ha movido.");
        }
        return;
      }
      const respuesta = await solicitar(ruta, "POST", data);
      setMensaje(respuesta.mensaje || "La solicitud se completó correctamente.");
      await actualizar();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Operación fallida");
    } finally { setOcupado(false); }
  }

  function cambiar<K extends keyof Ajustes>(claveAjuste: K, v: number) {
    setAjustes(s => ({...s, [claveAjuste]: v}));
  }

  if (!clave && !demo) return <main className="loginWrap">
    <section className="loginCard">
      <div className="marcaLogin"><div className="logotipo">♻ <span>EcoCan</span></div><span className="localPill">GESTIÓN LOCAL</span></div>
      <p className="loginEyebrow">RECICLAJE INTELIGENTE · FASE 2</p>
      <h1>Todo tu sistema, en un solo lugar.</h1>
      <p className="loginDescripcion">Consulta el estado del dispositivo, revisa la actividad y ajusta la configuración de forma sencilla.</p>
      <form onSubmit={entrarAlPanel}>
        <label htmlFor="clave-panel">Contraseña del panel</label>
        <input id="clave-panel" type="password" autoComplete="current-password" placeholder="Escribe tu contraseña" value={inputClave} onChange={ev=>setInputClave(ev.target.value)} required />
        <small>Usa la contraseña definida como <code>ECOCAN_APP_PASSWORD</code> en el archivo <code>.env.local</code>.</small>
        {errorAcceso && <div role="alert" className="alerta error">{errorAcceso}</div>}
        <button type="submit" disabled={cargandoAcceso}>{cargandoAcceso ? "Verificando acceso…" : "Acceder al panel"} <span aria-hidden="true">→</span></button>
      </form>
      <div className="loginSeparador"><span>o explora sin dispositivo</span></div>
      <button className="btnDemo" type="button" onClick={entrarEnDemo}>Abrir demostración interactiva</button>
      <div className="notaSeguridad"><span aria-hidden="true">ⓘ</span><p>El modo demostración usa datos ficticios. No se conecta al ESP32 ni controla el dosificador.</p></div>
    </section>
  </main>;

  const conectado = demo || Boolean(estado?.conectado);
  const estadoConexion = demo ? "Conectado · demo" : conectado ? "Dispositivo conectado" : "Dispositivo sin conexión";
  const notificacionesVisibles = notificaciones.length ? notificaciones : error ? [
    { titulo: "No se pudo actualizar el dispositivo", detalle: error, hora: "Ahora", tipo: "alerta" as const },
  ] : estado?.ultimoEvento ? [
    { titulo: "Actividad reciente", detalle: estado.ultimoEvento, hora: "Ahora", tipo: "info" as const },
  ] : [];

  return <main className="contenedor">
    <header className="cabecera">
      <div className="marcaCabecera"><div className="logotipo">♻ <span>EcoCan</span></div><p>Gestión inteligente de reciclaje</p></div>
      <div className="cabeceraDerecha">
        <span className={`estadoPill ${conectado ? "online" : "offline"}`}><i />{estadoConexion}</span>
        {demo && <span className="demoPill">DATOS DE EJEMPLO</span>}
        <div className="notificacionesWrap">
          <button className="btnNotificaciones" aria-label="Mostrar notificaciones" aria-expanded={notificacionesAbiertas} onClick={()=>setNotificacionesAbiertas(abierta=>!abierta)}>
            <span aria-hidden="true">🔔</span><span className="campanaTexto">Notificaciones</span>{notificacionesVisibles.length > 0 && <b>{notificacionesVisibles.length}</b>}
          </button>
          {notificacionesAbiertas && <aside className="notificacionesPanel">
            <div className="notificacionesTitulo"><div><strong>Notificaciones</strong><small>Actividad y avisos del sistema</small></div><button aria-label="Cerrar notificaciones" onClick={()=>setNotificacionesAbiertas(false)}>×</button></div>
            {notificacionesVisibles.length ? notificacionesVisibles.map((item, index)=><div className="notificacion" key={`${item.titulo}-${index}`}>
              <span className={`notificacionIcono ${item.tipo}`}>{item.tipo === "alerta" ? "!" : "✓"}</span><div><strong>{item.titulo}</strong><p>{item.detalle}</p><small>{item.hora}</small></div>
            </div>) : <p className="sinNotificaciones">Todo al día. No hay avisos nuevos.</p>}
          </aside>}
        </div>
        <button className="btnSecundario btnSalir" onClick={()=>{setClave("");setDemo(false);setEstado(null);setMensaje("");setError("");setSeccion("inicio");}}>Salir</button>
      </div>
    </header>
    {demo && <div className="avisoDemo"><span>Vista de demostración</span><p>Los datos y las acciones son simulados. Conecta tu ESP32 para consultar información real.</p><button onClick={()=>{setDemo(false);setEstado(null);}}>Conectar dispositivo real</button></div>}
    <nav className="navegacion" aria-label="Secciones del panel">
      {([["inicio","Resumen"],["estadisticas","Estadísticas"],["configuracion","Configuración"]] as [Seccion,string][]).map(([id,titulo])=><button key={id} className={seccion===id ? "activo" : ""} onClick={()=>{setSeccion(id);setMensaje("");}}>{titulo}</button>)}
      <span className="ultimaActualizacion">{demo ? "Actualización simulada en tiempo real" : "Actualización automática cada 2 s"}</span>
    </nav>
    <section className="introduccion"><div><span className="sobrelinea">{seccion === "inicio" ? "VISTA GENERAL" : seccion === "estadisticas" ? "RENDIMIENTO DEL SISTEMA" : "PREFERENCIAS DEL DISPOSITIVO"}</span><h1>{seccion === "inicio" ? "Resumen de EcoCan" : seccion === "estadisticas" ? "Estadísticas de actividad" : "Configuración del sistema"}</h1><p>{seccion === "inicio" ? "Un vistazo al estado del dispositivo y a la actividad reciente." : seccion === "estadisticas" ? "Revisa las detecciones, las raciones y los niveles registrados." : "Ajusta el dosificador y calibra los sensores para tu instalación."}</p></div><span className="codigo">{estado ? `${demo ? "SIMULADO" : estado.modoWifi} · ${estado.ip}` : "Esperando conexión"}</span></section>
    {error && <div role="alert" className="alerta error">⚠ {error}</div>}
    {mensaje && <div role="status" className="alerta exito">✓ {mensaje}</div>}

    {seccion === "inicio" && <>
      <section className="tarjetas">
        <div className="tarjeta"><span>OBJETOS DETECTADOS</span><strong>{estado?.totalObjetos ?? "—"}</strong><small>Detecciones del sensor · no valida el material</small></div>
        <div className="tarjeta"><span>PROGRESO DE RECICLAJE</span><strong>{estado ? `${estado.objetosEnCiclo} / ${estado.objetosPorRacion}` : "—"}</strong><small>{estado?.racionesPendientes ?? 0} ciclos automáticos pendientes</small></div>
        <div className="tarjeta"><span>RACIONES AUTOMÁTICAS</span><strong>{estado?.racionesAuto ?? "—"}</strong><small>Activadas por el sistema</small></div>
        <div className="tarjeta"><span>RACIONES MANUALES</span><strong>{estado?.racionesManual ?? "—"}</strong><small>Solicitadas desde el panel</small></div>
      </section>
      <section className="dosColumnas">
        <div className="panel"><div className="encabezadoPanel"><div><h2>Niveles de los depósitos</h2><p className="ayuda">Estimación basada en las lecturas de los sensores.</p></div><span className="etiquetaSuave">EN VIVO</span></div>
          <Nivel titulo="Alimento disponible" porcentaje={estado?.nivelComidaPct ?? null} distancia={estado?.distanciaComidaCm ?? null} icono="🥣" />
          <Nivel titulo="Contenedor de botellas" porcentaje={estado?.nivelBotellasPct ?? null} distancia={estado?.distanciaBotellasCm ?? null} icono="♻" />
        </div>
        <div className="panel"><h2>Estado del dispositivo</h2><p className="ayuda">Componentes principales de EcoCan.</p>
          <div className="estadoMotor"><span>Sensor de objetos</span><strong className={estado?.sensorDetecta ? "textoEstadoAviso" : "textoEstadoOk"}>{estado?.sensorDetecta ? "Objeto detectado" : estado ? "Listo para detectar" : "Sin datos"}</strong></div>
          <div className="estadoMotor"><span>Dosificador</span><strong>{estado?.servoOcupado ? "En movimiento" : estado ? "En reposo" : "Sin datos"}</strong></div>
          <div className="evento"><small>ACTIVIDAD RECIENTE</small><p>{estado?.ultimoEvento || "Conectando con el dispositivo…"}</p></div>
          <div className="acciones">
            <button disabled={!estado || ocupado || estado.servoOcupado} onClick={()=>void ejecutar("dispensar")}>{ocupado ? "Procesando…" : "Dispensar una ración"}</button>
            <button className="btnSecundario" disabled={!estado || ocupado || estado.servoOcupado} onClick={()=>void ejecutar("prueba")}>Probar dosificador</button>
          </div>
        </div>
      </section>
      <div className="notaPanel"><strong>Ten en cuenta:</strong> el sensor detecta presencia, pero no identifica el material. Los niveles son estimaciones y el servo no confirma físicamente la salida de alimento.</div>
    </>}

    {seccion === "estadisticas" && <section className="estadisticas">
      <div className="tarjetas tarjetasEstadistica">
        <div className="tarjeta"><span>DETECCIONES ACUMULADAS</span><strong>{estado?.totalObjetos ?? "—"}</strong><small>Objetos registrados por el sensor</small></div>
        <div className="tarjeta"><span>RACIONES AUTOMÁTICAS</span><strong>{estado?.racionesAuto ?? "—"}</strong><small>Generadas por detecciones</small></div>
        <div className="tarjeta"><span>RACIONES MANUALES</span><strong>{estado?.racionesManual ?? "—"}</strong><small>Solicitadas desde el panel</small></div>
      </div>
      <div className="panel graficoPanel"><div className="encabezadoPanel"><div><h2>Actividad de la semana</h2><p className="ayuda">{demo ? "Datos ficticios para explorar la experiencia del panel." : "La actividad histórica aparece aquí cuando el dispositivo la proporciona."}</p></div><span className="etiquetaSuave">ÚLTIMOS 7 DÍAS</span></div>
        {demo ? <div className="graficoBarras" role="img" aria-label="Gráfico de actividad de demostración durante los últimos siete días">{barrasDemo.map(({dia,valor})=><div className="columnaGrafico" key={dia}><span>{valor}</span><div className="barraGrafico"><i style={{height:`${valor}%`}} /></div><small>{dia}</small></div>)}</div> : <div className="sinHistorico"><span>▤</span><strong>Aún no hay historial disponible</strong><p>El dispositivo entrega los contadores actuales, pero todavía no un registro diario de actividad.</p></div>}
      </div>
      <div className="dosColumnas">
        <div className="panel"><h2>Estado de los depósitos</h2><p className="ayuda">Lectura actual de los sensores ultrasónicos.</p><Nivel titulo="Alimento disponible" porcentaje={estado?.nivelComidaPct ?? null} distancia={estado?.distanciaComidaCm ?? null} icono="🥣"/><Nivel titulo="Contenedor de botellas" porcentaje={estado?.nivelBotellasPct ?? null} distancia={estado?.distanciaBotellasCm ?? null} icono="♻"/></div>
        <div className="panel panelDetalle"><h2>Cómo interpretar estos datos</h2><p>Los conteos reflejan activaciones del sensor y no una clasificación del material. Los porcentajes de nivel son aproximados y no equivalen a peso ni a cantidad exacta.</p><div className="notaSeguridad"><span>ⓘ</span><p>Para consultar históricos reales es necesario que el dispositivo almacene y comparta esas mediciones.</p></div></div>
      </div>
    </section>}

    {seccion === "configuracion" && <section className="panel calibracion"><div className="encabezadoPanel"><div><h2>Calibración del dosificador</h2><p className="ayuda">Ajusta la respuesta del servomotor según la mecánica de tu equipo.</p></div><span className="etiquetaSuave">HS-311 · GPIO 18</span></div>
      <div className="avisoConfig"><strong>Antes de cambiar los valores</strong><p>Realiza las primeras pruebas sin alimento y comprueba que el brazo del servo se mueva libremente, sin golpear topes.</p></div>
      <div className="rejillaConfig">
        <Campo titulo="Posición cerrada · µs" valor={ajustes.cerradoUs} min={600} max={2400} paso={10} descripcion="Pulso de la posición de reposo" cambiar={n=>cambiar("cerradoUs",n)}/>
        <Campo titulo="Posición abierta · µs" valor={ajustes.abiertoUs} min={600} max={2400} paso={10} descripcion="Evita golpear topes mecánicos" cambiar={n=>cambiar("abiertoUs",n)}/>
        <Campo titulo="Paso · µs" valor={ajustes.pasoUs} min={2} max={30} descripcion="Un paso mayor produce un movimiento más rápido" cambiar={n=>cambiar("pasoUs",n)}/>
        <Campo titulo="Pausa entre pasos · ms" valor={ajustes.demoraPasoMs} min={15} max={50} descripcion="Pausa entre cada movimiento" cambiar={n=>cambiar("demoraPasoMs",n)}/>
        <Campo titulo="Tiempo de apertura · ms" valor={ajustes.mantenerAbiertoMs} min={300} max={3000} paso={100} descripcion="Tiempo que permanece en posición abierta" cambiar={n=>cambiar("mantenerAbiertoMs",n)}/>
      </div>
      <h3>Calibración de los niveles</h3><p className="ayuda">Mide la distancia del sensor con cada depósito vacío y con el nivel máximo previsto. Una distancia menor indica más contenido.</p>
      <div className="rejillaConfig">
        <Campo titulo="Alimento: depósito vacío · cm" valor={ajustes.comidaVacioCm} min={5} max={200} descripcion="Distancia hacia el fondo vacío" cambiar={n=>cambiar("comidaVacioCm",n)}/>
        <Campo titulo="Alimento: nivel lleno · cm" valor={ajustes.comidaLlenoCm} min={2} max={190} descripcion="Distancia al nivel máximo previsto" cambiar={n=>cambiar("comidaLlenoCm",n)}/>
        <Campo titulo="Botellas: depósito vacío · cm" valor={ajustes.botellasVacioCm} min={5} max={250} descripcion="Distancia hacia el fondo vacío" cambiar={n=>cambiar("botellasVacioCm",n)}/>
        <Campo titulo="Botellas: nivel lleno · cm" valor={ajustes.botellasLlenoCm} min={2} max={240} descripcion="Distancia al nivel máximo previsto" cambiar={n=>cambiar("botellasLlenoCm",n)}/>
      </div>
      <div className="acciones accionesFinales"><button disabled={!estado || ocupado || estado.servoOcupado} onClick={()=>void ejecutar("configuracion", ajustes)}>{demo ? "Guardar en demostración" : "Guardar cambios en el dispositivo"}</button>
        <button className="btnPeligro" disabled={!estado || ocupado || estado.servoOcupado} onClick={()=>{if(window.confirm(demo ? "¿Reiniciar los contadores de demostración?" : "¿Reiniciar todos los contadores del dispositivo?")) void ejecutar("reiniciar");}}>Reiniciar contadores</button></div>
      {demo && <p className="ayuda notaDemoConfig">En esta demostración los cambios no se guardan en un dispositivo real.</p>}
    </section>}
    <footer>EcoCan · Panel de gestión local · Para asistencia, contacta con la persona que administra el dispositivo.</footer>
  </main>;
}
