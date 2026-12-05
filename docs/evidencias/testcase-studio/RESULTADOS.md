# Resultados de pruebas funcionales Atlas

**Fecha de ejecución:** 2026-12-04 (hora local, UTC-03:00)
**Entorno:** Atlas local con Docker Compose, datos sintéticos y secretos de laboratorio en `.env` (ignorado por Git).

**Ejecución anterior:** Playwright en Microsoft Edge, modo headless (**Playwright (equivalente)**). Las capturas y videos enlazados en la tabla pertenecen a esa ejecución, no a TestCase Studio.

**Ejecución repetible:** `npm run test:e2e:testcase-studio`

**Salida real del runner:** [e2e-2026-12-04.txt](./e2e-2026-12-04.txt) — 5 pruebas aprobadas y TC-04 omitido.

**Intento adicional con TestCase Studio — 2026-12-04, hora local (UTC-03:00):** se verificó la extensión instalada, activa y fijada en Edge. En TC-01 registró la URL y los campos de correo y contraseña (enmascarada), pero no los clics de envío ni la navegación; el caso quedó incompleto y no se reprodujo como flujo completo. La exportación disponible es un script Playwright, pero Edge mostró la advertencia «podría dañar el dispositivo» para los archivos `.spec.js`; no se conservaron ni copiaron esos archivos. La captura de pantalla integrada no produjo una imagen y no se verificó un video de la extensión. Por ello, no se generó evidencia nueva atribuible a TestCase Studio.

| TC | Flujo | Esperado | Obtenido | Estado | Fecha | Archivos |
|---|---|---|---|---|---|---|
| TC-01 | Login inválido y luego válido (CP-AUT-01/02) | Credenciales incorrectas rechazadas sin sesión; credenciales correctas muestran panel admin. | Playwright (equivalente): API 401 y mensaje “Credenciales inválidas”; luego acceso admin 200 y rol `admin`. TestCase Studio: grabación parcial; no registró los clics ni completó el caso. | OK (Playwright equivalente); TestCase Studio parcial | 2026-12-04 | [pasos Playwright](./TC-01_pasos.png), [resultado Playwright](./TC-01_resultado.png), [video Playwright](./TC-01.webm); sin archivos de TestCase Studio |
| TC-02 | Crear cliente (CP-CLI-01/02) | Cliente creado y cuenta bancaria representada solo por sus últimos 4 dígitos. | Playwright (equivalente): cliente en la lista con riesgo medio, estado activo y cuenta `•••• 7890`. No se ejecutó ni capturó en TestCase Studio. | OK (Playwright equivalente) | 2026-12-04 | [pasos Playwright](./TC-02_pasos.png), [resultado Playwright](./TC-02_resultado.png), [video Playwright](./TC-02.webm) |
| TC-03 | Correo inválido (CP-CLI-03) | Con los demás campos válidos y solo `correo-invalido`, formulario rechazado y cliente no creado. | No se repitió con TestCase Studio ni se verificó en esta ejecución que todos los demás campos fueran válidos. El resultado previo de Playwright no acredita la repetición exacta solicitada. | No ejecutado (repetición solicitada) | 2026-12-04 | [evidencia Playwright anterior](./TC-03_resultado.png); sin evidencia de la repetición |
| TC-04 | Editor sin escritura (CP-ROL-01) | Editor puede leer clientes; intentos de escritura son rechazados. | No ejecutado. La vista Usuarios mostró únicamente `admin@atlas.cl`; no existe `editor@atlas.cl`. La creación de la cuenta y el establecimiento de su contraseña quedan pendientes de intervención manual. | No ejecutado | 2026-12-04 | Sin archivos de ejecución |
| TC-05 | Crear contrato (CP-CTO-01) | El contrato de prueba aparece en la lista. | Playwright (equivalente): el contrato se mostró en la lista con cliente, vigencia, monto y estado activo. No se ejecutó ni capturó en TestCase Studio. | OK (Playwright equivalente) | 2026-12-04 | [pasos Playwright](./TC-05_pasos.png), [resultado Playwright](./TC-05_resultado.png), [video Playwright](./TC-05.webm) |
| TC-06 | Auditoría (CP-AUD-01) | Eventos anteriores muestran actor y fecha. | Playwright (equivalente): la vista mostró eventos admin de creación de cliente y contrato, con actor y fecha/hora. No se rehízo ni capturó en TestCase Studio. | OK (Playwright equivalente) | 2026-12-04 | [pasos Playwright](./TC-06_pasos.png), [resultado Playwright](./TC-06_resultado.png), [video Playwright](./TC-06.webm) |

El caso omitido no cuenta como aprobado. Los otros cinco flujos aprobaron en la ejecución equivalente de Playwright, pero no constituyen grabaciones de TestCase Studio. El código reproducible está en [testcase-studio-flows.spec.js](../../../test/e2e/testcase-studio-flows.spec.js) y la configuración dedicada en [playwright.testcase-studio.config.js](../../../playwright.testcase-studio.config.js). El test TC-04 crea el usuario desde la pestaña **Usuarios** solo cuando existe `ATLAS_E2E_CREATE_EDITOR=true`; por defecto no crea cuentas. Las ejecuciones previas y la extensión no deben presentarse como una misma herramienta.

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

Las capturas y videos existentes provienen de ejecuciones reales de Playwright/Edge o de las páginas públicas capturadas el 2026-12-04; no son capturas del panel de TestCase Studio. No se guardaron contraseñas ni tokens en el repositorio o en las evidencias. No hay exportaciones completas ni capturas verificadas de TestCase Studio.
