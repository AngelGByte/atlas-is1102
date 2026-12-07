# EFT-06 — Compatibilidad de navegadores

- Fecha local: 2026-12-05, entre 22:33 y 22:34 (-03:00).
- Comando: `npm.cmd run test:compatibility`.
- Entorno: Playwright 1.65.1, Chromium, Firefox, WebKit y Edge (canal `msedge`).
- Resultado final: 4 pruebas de navegador aprobadas; 16 combinaciones navegador × viewport; 0 fallidas.
- Flujos ejercitados en cada viewport: crear cliente sintético, cargar un PDF sintético y comprobar auditoría.
- Inicio de sesión: realizado por interfaz en 1920 × 1080 para cada navegador; la misma sesión autenticada se reutilizó al cambiar los otros tres viewports.
- Salida tabular: [08_compatibilidad_resultados_20261205-223330.csv](./08_compatibilidad_resultados_20261205-223330.csv).
- Evidencia gráfica: 52 capturas PNG: inicio de sesión por navegador y resultados de cliente, PDF y auditoría por combinación. Los archivos incluyen navegador, flujo, viewport y fecha en el nombre.

| Navegador | Viewport | Login | Cliente | Carga PDF | Auditoría |
|---|---:|---|---|---|---|
| Chromium | 1920 × 1080 | OK | OK | OK | OK |
| Chromium | 1366 × 768 | Sesión reutilizada | OK | OK | OK |
| Chromium | 768 × 1024 | Sesión reutilizada | OK | OK | OK |
| Chromium | 390 × 844 | Sesión reutilizada | OK | OK | OK |
| Firefox | 1920 × 1080 | OK | OK | OK | OK |
| Firefox | 1366 × 768 | Sesión reutilizada | OK | OK | OK |
| Firefox | 768 × 1024 | Sesión reutilizada | OK | OK | OK |
| Firefox | 390 × 844 | Sesión reutilizada | OK | OK | OK |
| WebKit | 1920 × 1080 | OK | OK | OK | OK |
| WebKit | 1366 × 768 | Sesión reutilizada | OK | OK | OK |
| WebKit | 768 × 1024 | Sesión reutilizada | OK | OK | OK |
| WebKit | 390 × 844 | Sesión reutilizada | OK | OK | OK |
| Edge (`msedge`) | 1920 × 1080 | OK | OK | OK | OK |
| Edge (`msedge`) | 1366 × 768 | Sesión reutilizada | OK | OK | OK |
| Edge (`msedge`) | 768 × 1024 | Sesión reutilizada | OK | OK | OK |
| Edge (`msedge`) | 390 × 844 | Sesión reutilizada | OK | OK | OK |

## Incidencias de ejecución

1. WebKit no cargó los recursos estáticos al servir el entorno local por HTTP: la política CSP predeterminada incluía `upgrade-insecure-requests`. Se desactivó esa directiva únicamente fuera de producción; el contenedor existente mantiene la directiva y respondió HTTP 200. Tras el ajuste, WebKit aprobó todos los viewports.
2. Firefox expuso una carrera del test: el título cambiaba antes de que terminara de renderizarse la tabla del módulo. El helper ahora espera el título de la tabla correspondiente antes de interactuar; la corrida final aprobó los cuatro viewports.

Las capturas mantienen la resolución real del viewport. Por eso las de 768 px y 390 px tienen menos de 1280 px de ancho; no se ampliaron ni se presentaron como capturas nativas de mayor resolución.
