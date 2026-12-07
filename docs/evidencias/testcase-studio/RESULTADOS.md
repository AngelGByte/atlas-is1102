# Resultados de pruebas funcionales Atlas

**Fecha de ejecución:** 2026-12-06 (hora local, UTC-03:00).
**Entorno:** Atlas de la rama local, PostgreSQL aislado de laboratorio, datos sintéticos y
secretos de laboratorio cargados desde `.env` (ignorado por Git).

**Ejecución automatizada:** Playwright en Microsoft Edge, modo headless (**Playwright
(equivalente)**). Las capturas enlazadas pertenecen a esa ejecución, no a TestCase Studio.
Los archivos `*_pasos.png` son estados de la página de Atlas; no son una captura del panel
de pasos de la extensión.

**Ejecución repetible:** `npm run test:e2e:testcase-studio`

**Resultado actual:** 7/7 pruebas aprobadas. El archivo
[e2e-2026-12-06.txt](./e2e-2026-12-06.txt) conserva salida, fecha, comando y mensaje de
validación real de Edge. Los intentos previos también se conservan con sufijo `attempt*`;
incluyen los fallos reales de setup por rate limit heredado y cliente fixture ausente.

**Intento adicional con TestCase Studio — 2026-12-04, hora local (UTC-03:00):** se verificó la extensión instalada, activa y fijada en Edge. En TC-01 registró la URL y los campos de correo y contraseña (enmascarada), pero no los clics de envío ni la navegación; el caso quedó incompleto y no se reprodujo como flujo completo. La exportación disponible es un script Playwright, pero Edge mostró la advertencia «podría dañar el dispositivo» para los archivos `.spec.js`; no se conservaron ni copiaron esos archivos. La captura de pantalla integrada no produjo una imagen y no se verificó un video de la extensión. Por ello, no se generó evidencia nueva atribuible a TestCase Studio.

| TC | Flujo | Esperado | Obtenido | Estado | Fecha | Archivos |
|---|---|---|---|---|---|---|
| TC-01 | Login inválido y luego válido (CP-AUT-01/02) | Credenciales incorrectas rechazadas sin sesión; las válidas muestran panel admin. | Playwright (equivalente): 401 y mensaje “Credenciales inválidas”; luego 200 y rol `admin`. | OK (Playwright equivalente); no es grabación TestCase Studio | 2026-12-06 | [pasos](./TC-01_pasos.png), [resultado](./TC-01_resultado.png) |
| TC-02 | Crear cliente (CP-CLI-01/02) | Cliente creado con riesgo medio, activo y cuenta mostrando solo `7890`. | Playwright (equivalente): fila creada y cuenta presentada como `•••• 7890`; cuenta completa no aparece en la lista. | OK (Playwright equivalente); no es grabación TestCase Studio | 2026-12-06 | [pasos](./TC-02_pasos.png), [resultado](./TC-02_resultado.png) |
| TC-03 | Correo inválido (CP-CLI-03) | Todos los demás campos válidos; correo `correo-invalido`; rechazo visible y cliente no creado. | Playwright (equivalente): comprobó `validity.typeMismatch`; el formulario muestra “Incluye una '@' en la dirección de correo electrónico. A 'correo-invalido' le falta una '@'.”; cuenta/nombre/RUT/dirección/teléfono/riesgo/estado se completaron; el listado no aumentó. | OK (Playwright equivalente); no es grabación TestCase Studio | 2026-12-06 | [pasos](./TC-03_pasos.png), [resultado con error visible](./TC-03_resultado.png), [salida](./e2e-2026-12-06.txt) |
| TC-04 | Editor sin escritura (CP-ROL-01) | Editor lee clientes; creación/eliminación rechazada. | Editor lee lista; UI no presenta Nuevo/Editar/Eliminar; API POST y DELETE responden 403. | OK (Playwright equivalente); no es grabación TestCase Studio | 2026-12-06 | [pasos](./TC-04_pasos.png), [resultado](./TC-04_resultado.png), [salida 403](./e2e-2026-12-06.txt) |
| TC-05 | Crear contrato (CP-CTO-01) | Contrato aparece en la lista. | Playwright (equivalente): contrato activo visible con cliente, vigencia y monto. | OK (Playwright equivalente); no es grabación TestCase Studio | 2026-12-06 | [pasos](./TC-05_pasos.png), [resultado](./TC-05_resultado.png) |
| TC-06 | Auditoría (CP-AUD-01) | Auditoría muestra eventos anteriores, actor y fecha. | Playwright (equivalente): muestra creación de cliente y contrato con actor y fecha/hora. | OK (Playwright equivalente); no es grabación TestCase Studio | 2026-12-06 | [pasos](./TC-06_pasos.png), [resultado](./TC-06_resultado.png) |

El caso de búsqueda EFT-04 también aprobó en el mismo conjunto (7/7). El código
reproducible está en [testcase-studio-flows.spec.js](../../../test/e2e/testcase-studio-flows.spec.js)
y su configuración en [playwright.testcase-studio.config.js](../../../playwright.testcase-studio.config.js).
El test crea el usuario editor solo cuando `ATLAS_E2E_CREATE_EDITOR=true`; la cuenta se
creó en la base de laboratorio. Los resultados Playwright no se presentan como una
grabación de TestCase Studio.

## Evidencia externa

### SonarCloud — `main`

- El panel capturado el 2026-12-07 mostró Quality Gate **Passed** y **0 issues** abiertos.
- El análisis más reciente de `main` fue el 2026-12-05 y corresponde al commit
  `50d1cf5da5a5c623f612d19092d9a2f7208979fd`, verificado por la API pública.
- Captura: [`SONAR_main_2026-12-07.png`](../12_integracion_continua/SONAR_main_2026-12-07.png).
  El hash no aparece en el overview; la limitación queda documentada en
  [`12_integracion_continua/RESULTADOS.md`](../12_integracion_continua/RESULTADOS.md).

### GitHub Actions — último run de `main` consultado el 2026-12-07

- **Run:** [47471186658](https://github.com/AngelGByte/atlas-is1102/actions/runs/47471186658).
- **Commit:** `50d1cf5da5a5c623f612d19092d9a2f7208979fd` (`main`).
- **Estado global:** failure. `backup-restore`, `dependency-audit`, `test`, `tls`,
  `security`, `coverage`, `gitleaks` y `sonar` finalizaron con success; `accessibility`
  falló. El job `sonar` omitió los pasos de análisis por falta de secretos.
- El log atribuye seis fallos E2E a `ERR_CONNECTION_REFUSED` en `http://localhost:3333/`:
  el servidor del job se levantó en `3339`. No fue una violación axe. La corrección quedó
  en EFT-06 y pasó en el run de PR [47738526135](https://github.com/AngelGByte/atlas-is1102/actions/runs/47738526135).
- Captura: [`ACTIONS_main_2026-12-07.png`](../12_integracion_continua/ACTIONS_main_2026-12-07.png).
  URL y detalles adicionales: [`12_integracion_continua/RESULTADOS.md`](../12_integracion_continua/RESULTADOS.md).

## Archivos de evidencia

Las capturas existentes provienen de ejecuciones reales de Playwright/Edge o de las páginas públicas capturadas anteriormente; no son capturas del panel de TestCase Studio. No se guardaron contraseñas ni tokens en las evidencias. No hay exportaciones completas ni capturas verificadas del panel de TestCase Studio. Los videos locales no se copiarán a la entrega porque no fueron revisados fotograma a fotograma para descartar exposición de datos.
