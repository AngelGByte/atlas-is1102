# Casos de prueba EFT — Atlas, Caso A

**Fecha de consolidación:** 2026-12-06 (UTC-03:00).  
**Base:** requisitos `DER-*` derivados del encargo EFT autorizado; no se encontró una ERS
en `docs/`. Los resultados de regresión corresponden al 2026-12-06; cuando una prueba
anterior se conserva como evidencia se indica su fecha. La comparación EFT-07 y la E2E
Playwright (equivalente) se completaron el 2026-12-06.

| ID | Requisito | Tipo | Precondición / entradas | Salida esperada | Resultado obtenido / estado | Evidencia |
|---|---|---|---|---|---|---|
| EFT-01 | DER-RF-01, DER-SEG-01 | Funcional | API e integración con PostgreSQL; contraseña incorrecta de laboratorio. | HTTP 401 y respuesta genérica; sin sesión. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-02 | DER-RF-01 | Funcional | Cuenta admin sintética; contraseña válida. | HTTP 200 y token de sesión con rol admin. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-03 | DER-SEG-01 | Seguridad | Solicitud protegida con token malformado. | HTTP 401; no se entrega información protegida. | Aprobado, S-07. | `04_EFT_test-security_2026-12-05.txt`. |
| EFT-04 | DER-SEG-01 | Seguridad | JWT firmado con clave incorrecta. | HTTP 401. | Aprobado, S-08. | `04_EFT_test-security_2026-12-05.txt`. |
| EFT-05 | DER-SEG-01 | Seguridad | JWT `alg:none` en ruta protegida. | HTTP 401. | Aprobado, S-09. | `04_EFT_test-security_2026-12-05.txt`. |
| EFT-06 | DER-SEG-01 | Seguridad | JWT expirado en ruta protegida. | HTTP 401 y alerta observable. | Aprobado, S-10 y verificación de alertas de integración. | `04_EFT_test-security_2026-12-05.txt`; `npm test`. |
| EFT-07 | DER-SEG-07 | Seguridad | Intento de login con correo `' OR 1=1 --`. | No autenticar; HTTP 401 sin token. | Aprobado, S-11. | `04_EFT_test-security_2026-12-05.txt`. |
| EFT-08 | DER-SEG-08 | Seguridad | Enviar JSON malformado al login. | HTTP 400 sin detalles del parser ni stack. | Aprobado, S-13. | `04_EFT_test-security_2026-12-05.txt`. |
| EFT-09 | DER-SEG-08 | Seguridad | Enviar cuerpo JSON de 150 KiB. | HTTP 413 y mensaje genérico. | Aprobado, S-14. | `04_EFT_test-security_2026-12-05.txt`. |
| EFT-10 | DER-SEG-01 | Seguridad | Editor autenticado intenta crear cliente. | HTTP 403; sin escritura. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-11 | DER-SEG-01 | Funcional | Editor autenticado consulta el listado de clientes. | Lectura permitida; HTTP 200. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-12 | DER-SEG-01 | Seguridad | Desactivar editor y reutilizar el JWT existente. | La siguiente lectura protegida responde 401. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-13 | DER-RF-02, DER-RF-03 | Funcional | Admin crea cliente sintético con dirección y cuenta bancaria. | HTTP 201; respuesta presenta dirección y solo últimos 4 dígitos de cuenta. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-14 | DER-SEG-03 | Seguridad | Consultar columnas persistidas de cliente creado. | Los campos personales/financieros están cifrados; no persisten en texto claro. | Aprobado en integración para nombre, email, dirección y cuenta. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-15 | DER-SEG-02 | Funcional | Crear cliente con `correo-inválido`. | Rechazo HTTP 400; no crear cliente. | Aprobado en integración. La repetición visual TC-03 con todos los demás campos válidos no está ejecutada. | `npm test`; `testcase-studio/RESULTADOS.md`. |
| EFT-16 | DER-RF-02 | Funcional | Listado paginado con página 1 y página 2. | Orden estable, encabezados de total/página consistentes y sin notas en la lista. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-17 | DER-SEG-03 | Funcional / seguridad | Admin consulta detalle y exporta cliente sintético. | Dirección incluida en export; cuenta completa excluida y auditada. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-18 | DER-SEG-01 | Seguridad | Editor intenta exportar datos de cliente. | HTTP 403. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-19 | DER-RF-04 | Funcional | Admin crea contrato vinculado a cliente sintético. | HTTP 201; número y cliente vinculados. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-20 | DER-RF-04 | Regresión | Admin actualiza contrato creado. | HTTP 200 y nuevos datos visibles. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-21 | DER-SEG-04 | Seguridad | Subir PDF sin autenticación. | HTTP 401; no se almacena el archivo. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-22 | DER-SEG-04 | Seguridad | Subir bytes `MZ` con nombre terminado en `.pdf`. | HTTP 400 por firma no PDF. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-23 | DER-SEG-04 | Seguridad | Subir PDF mayor que 5 MiB. | HTTP 413. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-24 | DER-SEG-01, DER-SEG-04 | Seguridad | Editor intenta subir o descargar PDF. | HTTP 403; contenido no expuesto. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-25 | DER-SEG-04 | Seguridad | Subir PDF con nombre `../../contrato-sintetico.pdf`. | Nombre saneado; almacenamiento privado cifrado. | Aprobado: nombre `contrato-sintetico.pdf`; contenido en disco no es texto PDF legible. | `npm test`, `test/integration/api.test.js`; `test/contract-files.test.js`. |
| EFT-26 | DER-SEG-04, DER-SEG-05 | Seguridad / funcional | Admin descarga el PDF subido. | HTTP 200, tipo `application/pdf`, bytes idénticos; auditoría de descarga. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-27 | DER-SEG-06 | Seguridad | Repetir fallos de login y alcanzar límite. | Respuesta 429 y alerta filtrable de límite. | Aprobado en integración y S-18: intento 11 devuelve 429 entre procesos. | `npm test`; `04_EFT_test-security_2026-12-05.txt`. |
| EFT-28 | DER-SEG-06 | Seguridad | Consultar alertas después de fallos de login. | Alerta de login fallido con actor/severidad. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-29 | DER-SEG-06 | Seguridad | Ejecutar solicitudes con JWT inválido y expirado. | Alertas de ambos tipos consultables. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-30 | DER-SEG-06 | Seguridad | Editor intenta escritura restringida; admin consulta alertas. | HTTP 403 y alerta de acceso denegado visible. | Aprobado en integración. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-31 | DER-SEG-07 | Seguridad | ID de ruta con expresión SQL. | Respuesta 4xx; no ejecutar consulta manipulada. | Aprobado, S-15. | `04_EFT_test-security_2026-12-05.txt`. |
| EFT-32 | DER-SEG-08 | Seguridad | Respuesta 500 simulada. | Mensaje genérico sin detalle interno. | Aprobado en integración. La salida de test incluye el error simulado del servidor como diagnóstico de prueba, no como respuesta HTTP. | `npm test`, `test/integration/api.test.js`, 2026-12-05. |
| EFT-33 | DER-NFR-01/02/03 | Accesibilidad | Login, lista y formulario en 1280×800, 640×800, 390×844 y 320×700. | Sin axe serious/critical, texto base ≥16 px, foco visible, targets ≥44 px y sin overflow en vistas evaluadas. | Aprobado: 12 pruebas; 0 violaciones serious/critical, alcance limitado a las vistas indicadas. | `evidencias/04_ejecucion_automatizada/04_EFT_test-accessibility_2026-12-06.txt`; capturas en `evidencias/ui/`. |
| EFT-34 | DER-NFR-04, DER-RF-07 | Compatibilidad | Flujos UI en Chromium, Firefox, WebKit y Edge `msedge`; viewports 1920, 1366, 768 y 390 px. | Login, cliente, PDF y auditoría operativos en las 16 combinaciones. | Aprobado en la ejecución registrada: 4 proyectos, 16 combinaciones, 0 fallidas; login reutiliza sesión en 3 viewports. | `evidencias/08_compatibilidad/RESULTADOS.md`. |
| EFT-35 | DER-NFR-05 | Rendimiento | Listado paginado bajo 150 y 200 usuarios virtuales; main y rama; k6 y JMeter, tres corridas válidas por combinación. | P95 <300 ms y errores HTTP <1 %. | Aprobado para el perfil comparado: las 3 corridas por herramienta y versión cumplieron a 150/200 usuarios; 0 errores HTTP. Main JMeter tuvo un P95 de 417 ms en una corrida a 150 usuarios; se conserva como observación. DEF-09 se cierra solo para este perfil local. | `evidencias/09_rendimiento/RESULTADOS.md` y salidas comparativas fechadas. |
| EFT-36 | DER-SEG-09 | Seguridad estática | `npm audit` con el lockfile registrado. | Sin vulnerabilidades conocidas en dependencias. | Aprobado: 0 vulnerabilidades reportadas el 2026-12-06. | `evidencias/04_ejecucion_automatizada/04_EFT_npm-audit_2026-12-06.txt`. |
| EFT-37 | DER-SEG-10 | Seguridad estática | Gitleaks en historial y directorios actuales de código, pruebas, documentación y configuración; valores redacted. | Sin credenciales activas o secretos en artefactos versionados. | Parcial: los directorios actuales escaneados no tuvieron hallazgos; el historial reportó 4 coincidencias genéricas: 2 `projectKey` en `.vscode/settings.json` y 2 valores en `.env.example`. Los valores históricos se mantuvieron redactados y no se clasifican como seguros; si fueron usados, deben rotarse. | `evidencias/05_analisis_estatico_secretos_imagen/05_EFT_gitleaks_2026-12-06.txt`. |
| EFT-38 | DER-RF-01/02/04/06 | Regresión / UI | Flujos Playwright en Microsoft Edge headless, incluyendo rol Editor y búsqueda. | Seis flujos TC-01–TC-06 y búsqueda aprobados. | Aprobado: 7/7; TC-01–TC-06 y EFT-04 de búsqueda. Playwright (equivalente), no es grabación de TestCase Studio. | `evidencias/testcase-studio/RESULTADOS.md`; `e2e-2026-12-06.txt`. |
| EFT-39 | DER-SEG-09 | Seguridad estática | Imagen Docker construida desde la rama, analizada con Trivy 0.76.2. | Informar vulnerabilidades/secretos por severidad y paquete, sin ocultar hallazgos. | Aprobado en la imagen analizada: 0 vulnerabilidades y 0 secretos detectados; 19 paquetes OS y 101 paquetes Node inspeccionados. | `evidencias/05_analisis_estatico_secretos_imagen/05_EFT_trivy_2026-12-06.txt`. |
| EFT-40 | DER-SEG-07, DER-RF-02 | Seguridad / funcional | Admin busca un correo sintético existente y luego introduce `' OR '1'='1` en el cuadro de búsqueda. | La búsqueda válida filtra texto; el payload no altera consultas ni produce coincidencias adicionales. | Aprobado en la ejecución E2E del 2026-12-06: no hubo coincidencias adicionales ni consulta manipulada. | `test/e2e/testcase-studio-flows.spec.js`; `evidencias/testcase-studio/e2e-2026-12-06.txt`. |

## Alcance no cubierto por esta matriz

- Los pasos de la extensión TestCase Studio requieren grabación manual; las capturas
  existentes son Playwright (equivalente), no del panel de la extensión.
- Gitleaks dejó cuatro coincidencias históricas sin clasificar definitivamente; se requiere
  revisar y, si fueron credenciales operativas, rotarlas. SonarCloud actual y el nuevo run
  remoto de Actions no se capturaron. La grabación de TestCase Studio sigue incompleta.
- Los casos no constituyen certificación WCAG, ASVS, ISO/IEC 25010 ni opinión jurídica.
