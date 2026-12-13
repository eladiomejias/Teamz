![Teamz](https://raw.githubusercontent.com/eladiomejias/Teamz/main/src/assets/imgs/banner.webp)

# Teamz

**Teamz** es una **Progressive Web App (PWA)** de estadísticas y resultados de fútbol construida con **Ionic 5** y **Angular 10**. Permite consultar clasificaciones, calendarios por jornada, marcadores en directo, detalle de partidos, rendimiento de clubes y rankings de goleadores y asistentes de las principales competiciones europeas, con soporte instalable y funcionamiento sin conexión.

Demo en producción: [[https://teamz-pro.netlify.app](https://teamz-pwa.netlify.app/)]

---

## ¿Qué es Teamz?

Teamz reúne en una interfaz rápida, adaptable (móvil, tablet y escritorio) y con estética nativa toda la información clave del fútbol europeo. Al estar diseñada como una **PWA**, puede instalarse directamente en la pantalla de inicio de Android, iOS y ordenadores sin pasar por tiendas de aplicaciones, manteniendo en caché tanto la interfaz como las estadísticas consultadas recientemente.

### Competiciones incluidas

| Competición | País / Región | Tipo |
| :--- | :--- | :--- |
| **Premier League** | Inglaterra | Liga |
| **La Liga** | España | Liga |
| **Serie A** | Italia | Liga |
| **Bundesliga** | Alemania | Liga |
| **Ligue 1** | Francia | Liga |
| **UEFA Champions League** | Europa | Copa |
| **UEFA Europa League** | Europa | Copa |

Temporadas disponibles desde el selector global: **2022/23** hasta **2026/27**.

---

## Funcionalidades principales

### Experiencia deportiva y UI
- **Inicio personalizable**: buscador instantáneo por nombre o país, filtros por tipo (`Todas`, `Ligas`, `Copas UEFA`, `Favoritas`) y fijado de ligas favoritas persistente en el dispositivo.
- **Tabla de posiciones adaptable**: vistas intercambiables (`Resumen`, `Completa` y `Forma` de los últimos 5 encuentros) con indicadores visuales de clasificación europea, playoffs y descenso.
- **Calendario y resultados por jornada**: partidos agrupados por ronda/jornada con carga progresiva, filtro rápido por club y pestaña dedicada de partidos **En vivo**.
- **Detalle del partido (Broadcast Scoreboard)**: marcador con estado del encuentro, resultado al descanso, árbitro y estadio, dividido en pestañas de **Resumen** (línea de tiempo local/visitante de goles, tarjetas y cambios), **Estadísticas** comparativas y **Alineaciones** (once titular, formación, entrenador y banquillo desplegable).
- **Ficha de club**: escudo destacado, datos históricos, racha reciente, cuadrícula *Bento* de métricas de temporada (con cálculo automático a partir de los partidos jugados) y filtro de encuentros (`Todos`, `Jugados`, `Próximos`).
- **Líderes individuales**: podio visual para el Top 3 (`#1`, `#2`, `#3`) y listado completo de máximos goleadores y asistentes.
- **Tema claro / oscuro**: detección automática del sistema y selector manual con actualización en tiempo real de la barra de estado del navegador/PWA (`meta[name="theme-color"]`).

### Arquitectura PWA
- **Instalación nativa (`PwaService` + `<app-pwa-install-banner>`)**: captura del evento `beforeinstallprompt` en Android/Chrome/Edge/Desktop e instrucciones paso a paso automáticas para **Safari en iOS** (`Compartir` > `Añadir a pantalla de inicio`), además de botón de instalación rápida en la cabecera (`<app-pwa-install-button>`).
- **Modo sin conexión multicapa**:
  - **Service Worker (`ngsw-config.json`)**: precarga del *App Shell*, fuentes e iconos, y caché de red para endpoints de API (`freshness`) y escudos/banderas (`performance`).
  - **Respaldo local (`OfflineCacheService`)**: persistencia automática en `localStorage` con política LRU para mostrar datos guardados cuando no hay red.
  - **Indicador de red (`<app-pwa-offline-banner>`)**: aviso flotante al perder la conexión y confirmación automática al restablecerse.
- **Actualizaciones en caliente (`<app-pwa-update-prompt>`)**: detección mediante `SwUpdate` cuando se publica una nueva versión en producción para recargar con un toque.
- **Ergonomía móvil en modo Standalone**: soporte de `viewport-fit=cover` (`safe-area-inset`), *Pull-to-Refresh* (`<ion-refresher>`) en las pantallas de datos, accesos directos en el icono instalado (*App Shortcuts* en `manifest.webmanifest`) y compartido nativo mediante **Web Share API**.

---

## Fuentes de datos y configuración

El servicio `DataService` unifica dos proveedores bajo un mismo modelo de datos:

1. **football-data.org v4** (`src/app/services/football-data.service.ts`): utilizado para temporadas recientes (`>= 2025`). En desarrollo usa `proxy.conf.json` y en Netlify usa una regla de proxy en `src/_redirects` (`/football-data/*`) para evitar bloqueos CORS.
2. **API-Football v3** (`https://v3.football.api-sports.io`): utilizado para consulta histórica de temporadas `2022` a `2024`.

Las claves se configuran en `src/environments/environment.ts` (desarrollo) y `src/environments/environment.prod.ts` (producción):

```ts
export const environment = {
  production: true,
  apiFootball: {
    baseUrl: 'https://v3.football.api-sports.io',
    apiKey: 'TU_API_KEY_DE_API_FOOTBALL'
  },
  footballData: {
    baseUrl: '/football-data/v4',
    token: 'TU_TOKEN_DE_FOOTBALL_DATA'
  }
};
```

---

## Desarrollo en local

### Requisitos previos
- **Node.js** 16.x, 18.x o superior (los scripts incluyen `--openssl-legacy-provider` para compatibilidad con Webpack 4 / Angular 10 en versiones modernas de Node).
- **npm** 6+.

### Comandos principales

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar servidor de desarrollo (incluye proxy CORS hacia football-data.org)
npm start
# Disponible en http://localhost:4200

# 3. Generar compilación de producción con Service Worker PWA en la carpeta www/
npm run build:prod
```

> **Nota importante sobre PWA**: El Service Worker (`ngsw-worker.js`) solo se activa en compilaciones de producción (`npm run build:prod`). Si deseas probar el modo offline e instalación en local, sirve la carpeta `www/` con un servidor estático (por ejemplo, `npx http-server www -p 8080 -c-1`).

---

## Cómo publicar Teamz en Netlify

La aplicación está lista para desplegarse en **Netlify** con HTTPS automático (requisito indispensable para que el Service Worker y la instalación PWA funcionen).

El proyecto ya incluye el archivo `src/_redirects` configurado en `angular.json` para copiarse automáticamente dentro de `www/_redirects` al compilar:

```text
/football-data/*  https://api.football-data.org/:splat  200
/*                /index.html                           200
```

- La primera línea actúa como **proxy inverso en Netlify** para redirigir las peticiones `/football-data/v4/...` hacia `https://api.football-data.org/v4/...` sin errores de CORS.
- La segunda línea redirige todas las rutas del *router* de Angular (`/individual-league/140`, `/team`, etc.) a `index.html`.

---

### Opción 1: Despliegue continuo desde GitHub (Recomendado)

1. Sube tus cambios a tu repositorio de GitHub:
   ```bash
   git add .
   git commit -m "Upgrade UI and PWA components"
   git push origin main
   ```
2. Inicia sesión en [Netlify](https://app.netlify.com/) y haz clic en **Add new site** > **Import an existing project**.
3. Selecciona **GitHub** y elige el repositorio **Teamz**.
4. En **Build settings**, configura exactamente estos valores:
   - **Branch to deploy**: `main`
   - **Build command**:
     ```bash
     npm run build:prod
     ```
   - **Publish directory**:
     ```text
     www
     ```
5. *(Opcional pero recomendado)* En **Environment variables** (dentro de *Site configuration > Environment variables*), añade:
   - `NODE_VERSION` = `18` (o `16`)
   - `NPM_FLAGS` = `--legacy-peer-deps`
6. Haz clic en **Deploy site**. Cada nuevo `git push` a `main` compilará y actualizará automáticamente la PWA (y los usuarios con la app instalada recibirán el aviso de nueva versión disponible).

---

### Opción 2: Configuración declarativa con `netlify.toml` (Alternativa)

Si prefieres que Netlify detecte toda la configuración de compilación, cabeceras de caché del Service Worker y redirecciones sin configurar nada manualmente en el panel web, puedes crear un archivo `netlify.toml` en la raíz del proyecto con el siguiente contenido:

```toml
[build]
  command = "npm run build:prod"
  publish = "www"

[build.environment]
  NODE_VERSION = "18"
  NPM_FLAGS = "--legacy-peer-deps"

[[redirects]]
  from = "/football-data/*"
  to = "https://api.football-data.org/:splat"
  status = 200
  force = true

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/ngsw.json"
  [headers.values]
    Cache-Control = "no-cache, no-store, must-revalidate"

[[headers]]
  for = "/ngsw-worker.js"
  [headers.values]
    Cache-Control = "no-cache, no-store, must-revalidate"
```

---

### Opción 3: Despliegue manual con Netlify CLI

Si deseas compilar en tu máquina y subir directamente la carpeta `www/` generada:

```bash
# 1. Compilar la PWA en modo producción
npm run build:prod

# 2. Instalar Netlify CLI (si no la tienes instalada)
npm install -g netlify-cli

# 3. Iniciar sesión y vincular el sitio
netlify login
netlify init

# 4. Publicar la carpeta www en producción
netlify deploy --dir=www --prod
```

---

## Verificación de la PWA tras publicar en Netlify

Una vez publicado el sitio en tu dominio `https://tu-sitio.netlify.app`:

1. Abre Chrome DevTools (`F12`) > pestaña **Application**:
   - En **Manifest**, verifica que aparecen el nombre `Teamz`, los iconos y los accesos directos (*Shortcuts*).
   - En **Service Workers**, confirma que `ngsw-worker.js` aparece con estado **activated and is running**.
2. En móvil (Android Chrome o iOS Safari) o escritorio (Chrome / Edge):
   - Verás el banner inferior de **Instala Teamz** o el botón **Instalar** en la barra superior para añadir la aplicación a tu pantalla de inicio.

---

## Estructura relevante del proyecto

```text
src/
├── app/
│   ├── components/
│   │   ├── league-nav/            # Navegación rápida Tabla / Partidos / Líderes
│   │   ├── pwa-install-banner/    # Modal de instalación PWA + guía iOS Safari
│   │   ├── pwa-install-button/    # Botón de instalación e indicador offline en cabecera
│   │   ├── pwa-offline-banner/    # Banner reactivo de estado de conexión
│   │   ├── pwa-update-prompt/     # Aviso de nueva versión del Service Worker
│   │   ├── season-selector/       # Selector global de temporada
│   │   └── theme-toggle/          # Conmutador de tema claro / oscuro
│   ├── config/leagues.config.ts   # Catálogo de ligas, banderas y temporadas
│   ├── models/football.models.ts  # Interfaces unificadas de datos
│   ├── services/
│   │   ├── football-data.service.ts
│   │   ├── offline-cache.service.ts
│   │   ├── pwa.service.ts
│   │   ├── season.service.ts
│   │   └── theme.service.ts
│   └── data.service.ts            # Orquestador API-Football + football-data.org
├── manifest.webmanifest           # Manifiesto Web App (iconos, standalone, shortcuts)
├── _redirects                     # Reglas de proxy CORS y SPA routing para Netlify
└── index.html                     # Metaetiquetas PWA, iOS y precarga de tema
ngsw-config.json                   # Configuración del Service Worker de Angular
```
