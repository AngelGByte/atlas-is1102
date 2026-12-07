# Clasificación de requisitos derivados y trazabilidad — Atlas

**Fecha:** 2026-12-06 (UTC-03:00)  
**Fuente:** encargo EFT Caso A e instrucciones de trabajo entregadas por el equipo.  
**Límite:** no se encontró una ERS en `docs/`; los siguientes IDs `DER-*` son derivados y
no se atribuyen al documento ERS.

## Requisitos funcionales

| ID derivado | Requisito |
|---|---|
| DER-RF-01 | El sistema autentica usuarios activos con credenciales válidas y responde genéricamente ante credenciales inválidas. |
| DER-RF-02 | El administrador puede crear, consultar, actualizar, buscar y eliminar clientes de prueba según sus permisos. |
| DER-RF-03 | El registro de cliente contempla los campos requeridos para la gestión, incluida dirección y cuenta bancaria opcional. |
| DER-RF-04 | El administrador puede crear y consultar contratos vinculados a un cliente y validar sus fechas. |
| DER-RF-05 | El sistema permite cargar y descargar documentos PDF asociados a contratos por rutas autorizadas. |
| DER-RF-06 | El módulo de auditoría presenta actor, acción, entidad y fecha, con consulta/filtros disponibles. |
| DER-RF-07 | La interfaz se adapta a escritorio, tablet y móvil para los flujos evaluados. |

## Requisitos no funcionales

| ID derivado | Requisito |
|---|---|
| DER-NFR-01 | Tipografía base legible, foco visible, navegación por teclado y controles táctiles >=44 px en las vistas cubiertas. |
| DER-NFR-02 | Las vistas probadas deben conservar contenido y uso al reducir viewport; se utiliza 640 px como aproximación de zoom 200%, no como validación universal. |
| DER-NFR-03 | Las pantallas automatizadas no deben presentar violaciones axe `serious` o `critical`. |
| DER-NFR-04 | El sistema debe evaluarse en Chromium, Firefox, WebKit y Edge en los viewports especificados. |
| DER-NFR-05 | Para el listado bajo la carga definida, el criterio del caso es P95 <300 ms; el incumplimiento debe mantenerse visible como defecto. |
| DER-NFR-06 | La API y las pruebas deben poder ejecutarse en el entorno de laboratorio reproducible con Node y PostgreSQL. |

## Requisitos de seguridad

| ID derivado | Requisito |
|---|---|
| DER-SEG-01 | Aplicar autenticación y autorización por rol; editor no puede realizar operaciones administrativas de escritura. |
| DER-SEG-02 | Validar entradas en servidor y cliente; rechazar correo y valores fuera de formato/límite. |
| DER-SEG-03 | Proteger datos personales y financieros en reposo y en respuestas; no exponer cuentas completas. |
| DER-SEG-04 | Aceptar solo PDF validado por MIME/firma y límite de tamaño; almacenar cifrado fuera de la raíz pública y proteger rutas/nombres. |
| DER-SEG-05 | Registrar carga/descarga de documento y operaciones relevantes en auditoría con actor y fecha. |
| DER-SEG-06 | Registrar alertas para eventos de seguridad: fallos repetidos de login, 429, 403, token inválido o expirado. |
| DER-SEG-07 | Prevenir inyección en búsqueda/autenticación mediante validación/consultas seguras y comprobarlo con datos sintéticos. |
| DER-SEG-08 | Errores HTTP no deben revelar secretos, trazas ni detalles internos. |
| DER-SEG-09 | Dependencias auditadas; el umbral de salida de `npm audit` es cero vulnerabilidades reportadas. |
| DER-SEG-10 | Secretos de laboratorio no deben incorporarse a Git ni a evidencias compartidas. |

## Requisitos normativos

| ID derivado | Requisito/guía | Interpretación para esta evaluación |
|---|---|---|
| DER-NOR-01 | Ley 19.628 y modificaciones aplicables | Evaluar tratamiento con datos sintéticos y declarar las brechas de responsabilidad, finalidad, derechos y retención; no emitir dictamen jurídico. |
| DER-NOR-02 | Ley 21.719 y fecha de entrada en vigor | Citar la fuente oficial y fecha de consulta; la postergación atribuida a Ley 21.855 no queda verificada por la edición del Diario Oficial consultada. |
| DER-NOR-03 | ISO/IEC 25010 | Usar características de calidad como marco de clasificación; no afirmar certificación. |
| DER-NOR-04 | OWASP Top 10 / ASVS | Usar como guía de amenazas y controles; no afirmar conformidad integral. |
| DER-NOR-05 | WCAG 2.1 AA | Aplicar comprobaciones automatizadas y manuales a las vistas delimitadas; no afirmar certificación. |

## Matriz requisito → caso → evidencia

| Requisito | Casos | Evidencia actual | Estado de cobertura |
|---|---|---|---|
| DER-RF-01 | EFT-01, EFT-02, EFT-03, EFT-38 | [salida `npm test`](./evidencias/04_ejecucion_automatizada/04_EFT_npm-test_2026-12-06.txt); [RESULTADOS funcionales](./evidencias/testcase-studio/RESULTADOS.md) | Integración aprobada; 7/7 pruebas Playwright (equivalente) aprobadas. TestCase Studio incompleto. |
| DER-RF-02, DER-RF-03 | EFT-13, EFT-14, EFT-15, EFT-16, EFT-17 | [prueba de integración](../test/integration/api.test.js); [salida `npm test`](./evidencias/04_ejecucion_automatizada/04_EFT_npm-test_2026-12-06.txt) | Integración con datos sintéticos aprobada; TC-03 visual verificó correo inválido con los demás campos válidos y ningún cliente creado. |
| DER-RF-04, DER-RF-05 | EFT-19 a EFT-26, EFT-34 | [pruebas de contratos/PDF](../test/integration/api.test.js), [contrato PDF](../test/contract-files.test.js), [compatibilidad](./evidencias/08_compatibilidad/RESULTADOS.md) | Automatizado aprobado en integración y compatibilidad; grabación manual no sustituida. |
| DER-RF-06, DER-SEG-05/06 | EFT-26 a EFT-30, EFT-34 | [seguridad dinámica](./evidencias/06_seguridad_dinamica/RESULTADOS.md), [integración](../test/integration/api.test.js) | Alertas/eventos API aprobados; auditoría UI verificada en Playwright (equivalente). |
| DER-NFR-01/02/03 | EFT-33 | [resultados accesibilidad](./evidencias/eft-05-accessibility-2026-12-05/RESULTADOS.md) | 12 pruebas aprobadas; axe sin serious/critical en las vistas delimitadas. |
| DER-NFR-04, DER-RF-07 | EFT-34 | [matriz compatibilidad](./evidencias/08_compatibilidad/RESULTADOS.md) | 16 combinaciones aprobadas; login por navegador y sesión reutilizada en tres viewports. |
| DER-NFR-05 | EFT-35 | [resultados k6/JMeter](./evidencias/09_rendimiento/RESULTADOS.md) | Comparación controlada completada: 3/3 por herramienta y versión a 150/200 usuarios cumplen P95 <300 ms; DEF-09 se cierra solo para ese perfil de laboratorio. |
| DER-SEG-01/02/07/08 | EFT-03 a EFT-12, EFT-15, EFT-18, EFT-24, EFT-31, EFT-32, EFT-40 | [seguridad dinámica](./evidencias/06_seguridad_dinamica/RESULTADOS.md); [integración](../test/integration/api.test.js); [E2E](../test/e2e/testcase-studio-flows.spec.js) | Suite S-00–S-18 19/19; integración 11/11; búsqueda contra inyección y flujos E2E aprobados. |
| DER-SEG-03/04/05 | EFT-13, EFT-14, EFT-17, EFT-21 a EFT-26 | [integración API](../test/integration/api.test.js), [pruebas PDF](../test/contract-files.test.js) | Cifrado, saneamiento, autorización, límites y auditoría cubiertos por pruebas automatizadas. |
| DER-SEG-09 | EFT-36, EFT-39 | [salida npm audit](./evidencias/04_ejecucion_automatizada/04_EFT_npm-audit_2026-12-06.txt); [Trivy](./evidencias/05_analisis_estatico_secretos_imagen/05_EFT_trivy_2026-12-06.txt) | npm audit: 0 vulnerabilidades. Trivy: 0 vulnerabilidades en 19 paquetes OS y 101 paquetes Node de la imagen evaluada. |
| DER-SEG-10 | EFT-37 | [Gitleaks](./evidencias/05_analisis_estatico_secretos_imagen/05_EFT_gitleaks_2026-12-06.txt) | Sin coincidencias en los directorios actuales escaneados; 4 coincidencias históricas (2 projectKey y 2 valores en .env.example) requieren revisión. No se declara limpio el historial. |
| DER-NOR-01/02/03/04/05 | EFT-33, EFT-37, EFT-39 | [matriz de datos](./matriz-cumplimiento-datos.md); [plan](./plan-de-pruebas.md) | Revisión documental parcial; actualización legal automatizada limitada, requiere revisión humana/jurídica. |

## Criterios de estado

`Aprobado` solo se utiliza cuando existe salida real de la prueba; `Parcial` indica que la
prueba o el requisito se cubrió solo en parte; `No ejecutado` significa que no hay resultado
actual suficiente. Ningún requisito derivado se presenta como extracción de una ERS.
