# Resultados de pruebas funcionales Atlas

**Fecha de ejecución:** 2026-12-04 (hora local, UTC-03:00)
**Entorno:** Atlas local con Docker Compose, datos sintéticos y secretos de laboratorio en `.env` (ignorado por Git).

**Herramienta:** Playwright en Microsoft Edge, modo headless (**Playwright (equivalente)**). TestCase Studio no se instaló ni se usó; por tanto, no hay capturas ni exportaciones atribuidas a esa extensión.

**Ejecución repetible:** `npm run test:e2e:testcase-studio`

**Salida real del runner:** [e2e-2026-12-04.txt](./e2e-2026-12-04.txt) — 5 pruebas aprobadas y TC-04 omitido.

| TC | Flujo | Esperado | Obtenido | Estado | Fecha | Archivos |
|---|---|---|---|---|---|---|
| TC-01 | Login inválido y luego válido (CP-AUT-01/02) | Credenciales incorrectas rechazadas sin sesión; credenciales correctas muestran panel admin. | La API respondió 401 y se mostró “Credenciales inválidas”; después el acceso admin respondió 200 y el panel mostró el rol `admin`. | OK | 2026-12-04 | [pasos](./TC-01_pasos.png), [resultado](./TC-01_resultado.png), [video](./TC-01.webm) |
| TC-02 | Crear cliente (CP-CLI-01/02) | Cliente creado y cuenta bancaria representada solo por sus últimos 4 dígitos. | El cliente quedó en la lista con riesgo medio, estado activo y cuenta enmascarada `•••• 7890`; no se mostró el número completo. | OK | 2026-12-04 | [pasos](./TC-02_pasos.png), [resultado](./TC-02_resultado.png), [video](./TC-02.webm) |
| TC-03 | Correo inválido (CP-CLI-03) | Rechazo del correo inválido y cliente no creado. | La validación HTML5 impidió el envío; el diálogo permaneció abierto y el total de clientes no cambió. | OK | 2026-12-04 | [pasos](./TC-03_pasos.png), [resultado](./TC-03_resultado.png), [video](./TC-03.webm) |
| TC-04 | Editor sin escritura (CP-ROL-01) | Editor puede leer clientes; intentos de escritura son rechazados. | No ejecutado: no se creó `editor@atlas.cl` porque no estuvo disponible la aprobación específica requerida para crear la cuenta persistente. El test automatizado se omitió; no se atribuye un resultado ni se generó evidencia de este flujo. | No ejecutado | 2026-12-04 | Sin archivos de ejecución |
| TC-05 | Crear contrato (CP-CTO-01) | El contrato de prueba aparece en la lista. | El contrato creado se mostró en la lista con el cliente, vigencia, monto y estado activo. | OK | 2026-12-04 | [pasos](./TC-05_pasos.png), [resultado](./TC-05_resultado.png), [video](./TC-05.webm) |
| TC-06 | Auditoría (CP-AUD-01) | Eventos anteriores muestran actor y fecha. | La vista mostró eventos admin de creación de cliente y contrato, además de actor y fecha/hora. | OK | 2026-12-04 | [pasos](./TC-06_pasos.png), [resultado](./TC-06_resultado.png), [video](./TC-06.webm) |

El caso omitido no cuenta como aprobado. Los demás cinco flujos finalizaron sin fallos. El código reproducible está en [testcase-studio-flows.spec.js](../../../test/e2e/testcase-studio-flows.spec.js) y la configuración dedicada en [playwright.testcase-studio.config.js](../../../playwright.testcase-studio.config.js). El test TC-04 crea el usuario desde la pestaña **Usuarios** solo cuando existe `ATLAS_E2E_CREATE_EDITOR=true`; por defecto no crea cuentas.

## Evidencia externa

### SonarCloud — `main`

- **Quality Gate:** OK (la interfaz indica “Passed”).
- **Issues abiertos:** 0.
- **Commit analizado:** `d1f0be62d2f9ad2132a5a419c6e03b939d6b2c5a`.
- **Fecha del análisis:** 2026-11-24 04:51:17 UTC.
- [Panel de proyecto](./SONAR_main.png) muestra Quality Gate e issues; la interfaz no muestra el SHA en esa vista.
- [Vista de ramas](./SONAR_main_commit.png) muestra `main`, estado Passed y el SHA corto `d1f0be62`.

### GitHub Actions — último run de `main`

- **Run:** [#24](https://github.com/AngelGByte/atlas-is1102/actions/runs/45329230519)
- **Commit:** `d1f0be6` (`main`).
- **Estado:** Success; todos los jobs visibles finalizaron correctamente.
- **Observaciones:** GitHub mostró 9 avisos deprecando acciones que aún apuntan a Node.js 20; no cambiaron el resultado exitoso del run.
- **Captura:** [ACTIONS_main.png](./ACTIONS_main.png).

## Archivos de evidencia

Las capturas y videos provienen de ejecuciones reales de Playwright/Edge o de las páginas públicas capturadas el 2026-12-04. Las contraseñas y tokens no se guardaron en el repositorio ni en las capturas. No se generaron capturas o exportaciones de TestCase Studio.
