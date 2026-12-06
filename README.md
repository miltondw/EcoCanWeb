# EcoCan

### Tecnología para conectar reciclaje y bienestar animal

EcoCan es un prototipo académico de automatización que relaciona la detección de objetos con la dispensación de alimento para animales. Su propósito es explorar una solución integral donde la interacción con residuos reciclables pueda apoyar acciones de bienestar animal y, al mismo tiempo, acercar a la comunidad a una práctica ambiental responsable.

<table>
  <tr>
    <td width="52%">
      <a href="docs/GALERIA.md">
        <img src="docs/images/panel-resumen-demo.webp" alt="Captura representativa del panel EcoCan en modo demostración">
      </a>
    </td>
    <td width="48%">
      <strong>Impacto ambiental y social</strong><br>
      EcoCan busca promover hábitos de reciclaje, conectar esa propuesta con la alimentación canina y comunicar su funcionamiento mediante una interfaz accesible.<br><br>
      <strong>Tecnologías utilizadas</strong><br>
      ESP32, sensores ultrasónicos e infrarrojo, servomotor, Next.js, React y TypeScript.<br><br>
      <strong>Repositorios</strong><br>
      <a href="https://github.com/miltondw/EcoCanWeb">EcoCanWeb</a> ·
      <a href="https://github.com/miltondw/EcoCan_Esp32">EcoCan_Esp32</a>
    </td>
  </tr>
</table>

> **Estado del proyecto:** aplicación local para interactuar con un ESP32 compatible. No se presenta como un servicio desplegado en producción. La interfaz web registra lecturas informadas por el dispositivo, pero no identifica ni verifica el material reciclable.

**Galerías:** [Capturas del panel](docs/GALERIA.md) · [Construcción del prototipo](https://github.com/miltondw/EcoCan_Esp32/blob/docs/evidencias-ecocan-20261206/docs/EVIDENCIAS.md)

## Contenido

- [Qué ofrece](#qué-ofrece)
- [Arquitectura](#arquitectura)
- [Tecnologías](#tecnologías)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Requisitos e instalación](#requisitos-e-instalación)
- [Configuración local y conexión](#configuración-local-y-conexión)
- [API de la aplicación](#api-de-la-aplicación)
- [Estado actual y próximos pasos](#estado-actual-y-próximos-pasos)
- [EcoCan en la Feria de Ingeniería de Sistemas de la UFPSO](#ecocan-en-la-feria-de-ingeniería-de-sistemas-de-la-ufpso)
- [Reconocimientos](#reconocimientos)
- [Autoría y contexto](#autoría-y-contexto)

## Qué ofrece

El panel presenta las lecturas y los controles disponibles en la versión actual:

| Área | Funcionalidad |
| --- | --- |
| **Resumen** | Objetos detectados, avance del ciclo hacia la siguiente ración y contadores de raciones automáticas y manuales. |
| **Depósitos** | Distancia medida y nivel porcentual estimado de alimento y botellas, calculado a partir de sensores ultrasónicos. |
| **Estado del dispositivo** | Estado informado por el sensor infrarrojo, estado lógico del servo y último evento comunicado. |
| **Acciones** | Solicitar una ración manual, probar el dosificador, guardar ajustes o reiniciar contadores. |
| **Configuración** | Ajustes del movimiento del servo y calibración de las distancias de vacío y lleno para ambos depósitos. |
| **Demostración** | Recorrer la interfaz con datos ficticios sin enviar comandos al ESP32. La actividad y las acciones de este modo son simuladas. |

El navegador solicita el estado aproximadamente cada **2,2 segundos** mientras el panel está abierto. Los números de detecciones y raciones corresponden a los contadores actuales que entrega el dispositivo; la aplicación web no mantiene por sí misma un historial diario.

## Arquitectura

```mermaid
flowchart LR
    Browser["Navegador<br/>Panel EcoCan"]
    Next["Aplicación Next.js<br/>interfaz y rutas API"]
    ESP32["ESP32<br/>API HTTP del firmware"]
    Sensors["Sensores<br/>ultrasónicos e infrarrojo"]
    Servo["Servomotor<br/>dosificador"]

    Browser <-->|"Panel: ECOCAN_APP_PASSWORD"| Next
    Next <-->|"HTTP local: ECOCAN_DEVICE_KEY"| ESP32
    Sensors --> ESP32
    ESP32 --> Servo
```

La aplicación Next.js actúa como intermediaria: el navegador consulta las rutas de la aplicación y estas se comunican con la API HTTP del ESP32. La clave del dispositivo se configura en el servidor Next.js y no se envía al navegador. El firmware compatible se mantiene en el [repositorio EcoCan_Esp32](https://github.com/miltondw/EcoCan_Esp32).

## Tecnologías

- **Next.js 16** — aplicación web y rutas API.
- **React 19** — interfaz del panel.
- **TypeScript** — tipos de la aplicación.
- **ESP32** — dispositivo externo que sirve la API HTTP y controla sensores y servo.

El proyecto web no declara una base de datos ni Prisma como dependencias.

## Estructura del proyecto

```text
.
├── app/
│   ├── api/
│   │   ├── autenticacion/route.ts
│   │   ├── configuracion/route.ts
│   │   ├── dispensar/route.ts
│   │   ├── estado/route.ts
│   │   ├── prueba/route.ts
│   │   └── reiniciar/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── lib/
│   └── proxy.ts
├── .env.local.example
├── next.config.ts
├── package.json
├── package-lock.json
└── pnpm-lock.yaml
```

- **`app/`** contiene la interfaz de página, el layout raíz y los estilos globales. La interfaz y su estado se implementan en `app/page.tsx`.
- **`app/api/`** contiene las rutas del servidor Next.js. Las rutas de control validan el acceso y delegan las operaciones del dispositivo al proxy; autenticación solo comprueba la contraseña del panel.
- **`lib/proxy.ts`** centraliza la validación de la contraseña del panel, la lectura de la URL y la clave del ESP32, la conversión de configuración y las solicitudes HTTP al dispositivo. También establece un tiempo límite para esas solicitudes.
- **`.env.local.example`** documenta las variables necesarias; `.env.local` se excluye de Git.

## Requisitos e instalación

Se necesita Node.js compatible con Next.js 16 y npm. Los comandos siguientes usan `package-lock.json`; `package.json` define los scripts `dev`, `build` y `start`.

1. Clona el repositorio y entra en su directorio:

   ```bash
   git clone https://github.com/miltondw/EcoCanWeb.git
   cd EcoCanWeb
   ```

2. Instala las dependencias:

   ```bash
   npm ci
   ```

3. Crea la configuración local siguiendo [Configuración local y conexión](#configuración-local-y-conexión).

4. Inicia el servidor de desarrollo:

   ```bash
   npm run dev
   ```

5. Abre [http://localhost:3000](http://localhost:3000).

Para compilar y ejecutar la versión de producción local:

```bash
npm run build
npm run start
```

El servidor se inicia con `--hostname 0.0.0.0`, por lo que escucha en las interfaces de red disponibles. Limita el acceso a una red de confianza. `package.json` no define scripts de lint ni de pruebas.

## Configuración local y conexión

1. Crea `.env.local` a partir del ejemplo:

   ```powershell
   Copy-Item .env.local.example .env.local
   ```

   En macOS o Linux, puedes usar `cp .env.local.example .env.local`.

2. Edita `.env.local` y define:

   | Variable | Uso |
   | --- | --- |
   | `ECOCAN_DEVICE_URL` | Dirección base HTTP del ESP32 que puede alcanzar el proceso Next.js. |
   | `ECOCAN_DEVICE_KEY` | Clave compartida con la `API_KEY` configurada en el firmware. |
   | `ECOCAN_APP_PASSWORD` | Contraseña local que solicita el panel antes de permitir operaciones. |

   El archivo de ejemplo contiene valores de muestra: **reemplázalos antes de usar el sistema**. Usa claves distintas para el panel y el dispositivo, no publiques `.env.local` y no antepongas `NEXT_PUBLIC_` a estas variables.

3. Conecta el equipo que ejecuta Next.js a una red desde la que pueda alcanzar el ESP32:

   - **ESP32 conectado a una red Wi-Fi existente:** conecta la computadora a esa misma red y usa la dirección que el firmware muestra en el monitor serie, por ejemplo `http://192.168.1.120`.
   - **Punto de acceso del ESP32:** conecta la computadora a la red Wi-Fi creada por el dispositivo y configura la URL de acuerdo con su firmware; el ejemplo del proyecto indica `http://192.168.4.1`.

   En ambos casos, la computadora que ejecuta Next.js debe tener conectividad IP con el dispositivo. La dirección del ejemplo no garantiza que coincida con la configuración de cada instalación. Si se cambia `.env.local`, reinicia el servidor.

4. Inicia la aplicación y escribe `ECOCAN_APP_PASSWORD` en la pantalla de acceso. El modo de demostración permite explorar el panel sin conectar el dispositivo, pero **sus datos son ficticios y sus acciones no controlan el hardware**.

La comunicación descrita es HTTP en una red local. Esta aplicación no implementa autenticación avanzada, sesiones de usuario ni transporte cifrado; no la expongas directamente a Internet ni uses contraseñas reutilizadas.

## API de la aplicación

Las rutas de control comprueban `ECOCAN_APP_PASSWORD` mediante la cabecera `X-EcoCan-Panel` y reenvían las solicitudes al ESP32 con `X-EcoCan-Key`. La API del dispositivo debe ser compatible con las rutas del firmware enlazado.

| Ruta de la aplicación | Método | Ruta del ESP32 | Función |
| --- | --- | --- | --- |
| `/api/estado` | `GET` | `/status` | Devuelve el estado y las lecturas actuales del dispositivo. |
| `/api/configuracion` | `POST` | `/config` | Envía ajustes numéricos del servo y calibración de niveles. |
| `/api/dispensar` | `POST` | `/dispensar` | Solicita una dispensación manual. |
| `/api/prueba` | `POST` | `/prueba` | Solicita la prueba del dosificador. |
| `/api/reiniciar` | `POST` | `/reiniciar` | Solicita reiniciar los contadores del dispositivo. |

La configuración se envía a la aplicación como JSON con valores numéricos y se convierte a `application/x-www-form-urlencoded` para el ESP32. Los campos que usa el panel son `cerradoUs`, `abiertoUs`, `pasoUs`, `demoraPasoMs`, `mantenerAbiertoMs`, `comidaVacioCm`, `comidaLlenoCm`, `botellasVacioCm` y `botellasLlenoCm`. La ruta `/api/autenticacion` (`GET`) es adicional: comprueba la contraseña del panel y no es una ruta de control del firmware.

## Estado actual y próximos pasos

### Alcance y limitaciones

- La interfaz necesita un ESP32 accesible para mostrar lecturas reales; la demostración es simulada.
- El sensor de objetos informa detecciones, pero el sistema no demuestra que identifique o clasifique el material reciclable.
- Los porcentajes de los depósitos son estimaciones derivadas de distancia y calibración; no son medidas de peso ni conteos exactos de botellas.
- El indicador del servo describe el estado lógico comunicado por el dispositivo, no confirma la salida física de alimento.
- En modo real, la aplicación muestra los contadores actuales que entrega el ESP32. No hay persistencia web ni historial diario implementados; el gráfico de siete días solo presenta datos de demostración.
- El acceso al panel es una contraseña compartida configurada localmente, no un sistema de cuentas o sesiones.
- No se encontró una base de datos, Prisma, un archivo de licencia ni una suite de pruebas automatizadas en este repositorio.
- Se preparó una [galería de capturas del panel](docs/GALERIA.md) en **modo demostración**, con datos ficticios identificados; siguen pendientes capturas verificables del panel conectado al ESP32.

### Mejoras posibles

Estas son oportunidades de evolución, no funcionalidades ya implementadas:

- Añadir persistencia e historial de lecturas si el alcance del proyecto lo requiere.
- Diseñar pruebas automatizadas para las rutas API y el comportamiento del panel.
- Documentar el protocolo y los pasos de puesta en marcha junto con el firmware.
- Evaluar mecanismos de autenticación y transporte adecuados si el sistema se expone fuera de una red local.
- Investigar cómo validar mejor las detecciones y confirmar la dispensación física.
- Definir y documentar una licencia antes de invitar a la reutilización o distribución del código.

## EcoCan en la Feria de Ingeniería de Sistemas de la UFPSO

EcoCan fue presentado durante la **Feria de Ingeniería de Sistemas de la Universidad Francisco de Paula Santander Ocaña (UFPSO)**. En la actividad se socializó la propuesta de reciclaje, la alimentación canina, la automatización del prototipo y la integración entre electrónica y software.

![Fotografía editada de la presentación de EcoCan en la Feria de Ingeniería de Sistemas de la UFPSO](docs/images/feria-ufpso-ecocan.webp)

*Fotografía editada para documentación: la imagen fue corregida en orientación y presentación visual. Se comparte como evidencia de la socialización del proyecto; no constituye una prueba del funcionamiento electrónico, mecánico o de dispensación.*

Consulta también las [capturas del panel](docs/GALERIA.md), claramente identificadas como **modo demostración**.

## Reconocimientos

EcoCan contó con el apoyo de:

- **Instituto Técnico Industrial Lucio Pabón Núñez**, por el apoyo en la estructura de aluminio.
- **Tecnoparque Ocaña**, por facilitar espacios, orientación y herramientas.

## Autoría y contexto

EcoCan se desarrolla en un contexto académico y de prototipado; este repositorio corresponde a la **Fase 2 del panel web**. El código de la aplicación web está mantenido en GitHub por [@miltondw](https://github.com/miltondw). Para consultar el proyecto complementario del dispositivo, visita [EcoCan_Esp32](https://github.com/miltondw/EcoCan_Esp32).

No hay documentación académica adicional enlazada desde este repositorio. La documentación técnica del firmware y del protocolo debe consultarse en el repositorio del ESP32. Instituciones, docentes y colaboradores interesados pueden revisar el código y proponer mejoras mediante los canales de colaboración de GitHub.
