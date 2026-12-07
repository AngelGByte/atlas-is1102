# EFT-05 — Accesibilidad

- Fecha de ejecución: 2026-12-05 22:13 (-03:00).
- Comando: `npm.cmd run test:accessibility -- test/e2e/accessibility.spec.js`.
- Entorno: Playwright con Chromium, servidor local en `127.0.0.1:3339` y datos sintéticos.
- Resultado: 12 pruebas aprobadas, 0 fallidas.
- axe-core: 0 violaciones de impacto `serious` o `critical` en las vistas evaluadas.
- También se verificaron tamaño base de 16 px, foco visible, áreas táctiles de al menos 44 × 44 px y ausencia de desbordamiento horizontal en las pantallas cubiertas.

| Vista | Viewport |
|---|---:|
| Escritorio | 1280 × 800 |
| Zoom equivalente al 200 % | 640 × 800 |
| Móvil | 390 × 844 |
| Móvil estrecho | 320 × 700 |

Se capturaron las vistas de inicio de sesión, listado de clientes y formulario de cliente para cada viewport. Los PNG conservan el tamaño real del viewport; no se reescalaron.
