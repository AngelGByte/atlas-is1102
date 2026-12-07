# Plan de pruebas EFT — Atlas, Caso A

**Versión:** 1.0  
**Fecha de actualización:** 2026-12-06 (hora local UTC-03:00)  
**Rama evaluada:** `eft-caso-a`  
**Alcance del proyecto:** prototipo académico de gestión de clientes y contratos en Chile.

## 1. Introducción y base de requisitos

Este plan organiza la iteración de calidad y seguridad EFT sobre Atlas después de cambios
en clientes, documentos PDF, auditoría, accesibilidad y compatibilidad. El encargo y el
contexto entregados por el equipo describen autenticación, clientes, contratos, documentos,
auditoría, alertas y uso multidispositivo, pero no se encontró un ERS en `docs/`.
Por ello, los requisitos de este plan son **derivados del encargo y del alcance autorizado**
y se identifican con `DER-RF`, `DER-NFR`, `DER-SEG` y `DER-NOR`. No se presentan como
requisitos textuales del ERS ni se asignan IDs ficticios del ERS.

## 2. Alcance

**Incluye:** inicio de sesión y roles; gestión y búsqueda de clientes; cifrado de dirección
y datos bancarios; carga, almacenamiento, descarga y auditoría de PDF; alertas de seguridad;
accesibilidad; compatibilidad en Chromium, Firefox, WebKit y Edge; pruebas automatizadas,
dependencias, carga y registro de defectos.

**No incluye:** certificación legal o de seguridad, despliegue productivo, pruebas con datos
personales reales, grabaciones atribuidas a TestCase Studio que no se hayan realizado,
validación de un SLA mensual, ni aprobación de las pantallas SonarCloud/GitHub Actions sin
evidencia actual.

## 3. Objetivos y estrategia

1. Verificar los cambios funcionales mediante pruebas unitarias, integración y flujos de UI.
2. Comprobar autorización por rol, validación de entradas, cifrado, auditoría y tratamiento
   de errores.
3. Medir accesibilidad y compatibilidad en tamaños y motores definidos.
4. Medir percentiles y errores con k6 y JMeter en un entorno local documentado; separar
   explícitamente una prueba de laboratorio de cualquier afirmación de capacidad productiva.
5. Registrar cada resultado con fecha, comando, artefacto y estado real.

Se priorizan pruebas automatizadas deterministas e integración contra una base PostgreSQL
de laboratorio. Los recorridos manuales de TestCase Studio quedan como guion para el equipo;
Playwright se identifica como herramienta distinta y no reemplaza evidencia de grabación.

## 4. Tipos de prueba

| Tipo | Técnica/herramienta | Cobertura |
|---|---|---|
| Funcional y regresión | `npm test`, Vitest, Playwright | Login, clientes, contratos, documentos, roles y navegación. |
| Seguridad estática/dinámica | `npm audit`, pruebas de seguridad propias, revisión de dependencias | Validación, autorización, JWT, inyección, cabeceras, límites y secretos/dependencias. |
| Datos sensibles | PostgreSQL de laboratorio e integración | Cifrado de dirección/cuenta/documento y enmascaramiento. |
| Accesibilidad | Playwright, axe-core | Vistas principales, teclado, foco, contraste automatizado, tamaños y viewports. |
| Compatibilidad | Playwright | Chromium, Firefox, WebKit y Edge `msedge`; viewports 1920, 1366, 768 y 390 px. |
| Rendimiento | k6 y Apache JMeter | Listado paginado a 50, 150 y 200 usuarios; umbral definido para el caso: P95 <300 ms. |
| Normativa | Revisión documental con fuentes oficiales | Ley 19.628, estado de Ley 21.719/21.855, ISO/IEC 25010, OWASP y WCAG. |

## 5. Criterios

### Entrada

- Rama y versión identificadas; dependencias instaladas desde el lockfile.
- Docker/PostgreSQL saludables para integración; datos únicamente sintéticos.
- Configuración local disponible sin copiar `.env`, claves o contraseñas a evidencias.
- Para pruebas comparativas, mismo hardware, imagen Node, pool, base y dataset lógico; reiniciar
  ambos contenedores antes de cada corrida.

### Salida y aceptación

- Ningún test funcional o de seguridad introducido por la iteración falla.
- Cobertura de líneas, funciones, ramas y sentencias >=70%.
- `npm audit` sin vulnerabilidades reportadas.
- axe sin violaciones `serious` o `critical` en las vistas evaluadas; resultados y limitaciones
  se registran por viewport.
- Todas las combinaciones navegador/viewport solicitadas se informan, sin ocultar fallos.
- Rendimiento aceptado solo si P95 <300 ms en los niveles de concurrencia evaluados; cualquier
  exceso mantiene el defecto abierto. Cero errores HTTP no equivale a cumplir latencia.
- Cada artefacto identifica comando/fuente y fecha. No se declaran como ejecutados los casos
  pendientes, ni como completos los flujos manuales no grabados.

### Recursos

| Recurso | Uso |
|---|---|
| Equipo de pruebas Windows; Node.js; Docker Desktop | Aplicación y herramientas locales. |
| PostgreSQL 16; datos sintéticos | Integración y carga. |
| Playwright, Chromium, Firefox, WebKit y Edge | UI, accesibilidad y compatibilidad. |
| k6 2.4.0; Apache JMeter 5.6.3; Java para JMeter | Carga y percentiles. |
| Equipo EFT y responsable docente | Revisión de resultados y ejecución manual de TestCase Studio. |

## 6. Cronograma y evidencia temporal

| Fecha local | Hito documentado |
|---|---|
| 2026-12-04 | Ejecución funcional equivalente a Playwright; extensión TestCase Studio parcialmente inspeccionada. |
| 2026-12-05 | Accesibilidad, compatibilidad y matriz inicial de rendimiento EFT-07. |
| 2026-12-06 | Regresión final: npm test 11/11, Vitest 4/4, seguridad 19/19, cobertura 78,89 % líneas, npm audit 0; E2E Playwright (equivalente) 7/7; comparación k6/JMeter y escaneo Trivy ejecutados. Gitleaks encontró cuatro coincidencias históricas que requieren revisión; no se declaran como falsos positivos. |

Las fechas anteriores describen hitos y no implican que todos los artefactos de la entrega
estén completos. Los horarios de cada prueba deben leerse de su salida individual.

## 7. Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| No hay ERS disponible | Requisitos `DER-*` trazables al encargo; no inventar IDs ni criterios atribuidos al ERS. |
| Datos personales o secretos en artefactos | Usar datos sintéticos; excluir `.env`, tokens, cookies y contraseñas; revisar salidas antes de publicar. |
| Carga en el mismo equipo que la aplicación | Informar que el resultado es de laboratorio; no extrapolar a producción; comparar con entorno idéntico. |
| Limitación de roles o cuentas de prueba | Marcar la prueba como pendiente si su precondición no existe; no crear cuentas persistentes sin autorización puntual. |
| Accesibilidad automatizada incompleta | Combinar axe con revisión manual de teclado, foco, zoom y legibilidad; informar el alcance real. |
| Estado legal sujeto a publicación/entrada en vigor | Verificar BCN y Diario Oficial en fecha de consulta; describir la falta de confirmación, no asumir vigencia. |

## 8. Normativa y fuentes

- **Ley 19.628:** referencia de protección de la vida privada y tratamiento de datos
  personales. Debe revisarse en texto vigente oficial y junto con las modificaciones
  aplicables.
- **Ley 21.719:** ficha oficial de [LeyChile/BCN](https://www.bcn.cl/leychile/navegar?idNorma=1209272).
  Consultada el 2026-12-06; el texto consultable señala publicación 13-12-2024 y entrada
  en vigor 01-12-2026. La edición del Diario Oficial de 23-11-2026, consultada el
  2026-12-06, devuelve “No existen publicaciones en esta edición en la fecha seleccionada”;
  tampoco la consulta de la edición 06-12-2026 mostró publicaciones. Por ello no se da por
  comprobada en la edición señalada la modificación atribuida a la Ley 21.855 ni la
  postergación al 15-10-2027. Verificar promulgación y publicación oficial antes de afirmar
  ese cambio como ley vigente. En la consulta automatizada del 2026-12-06 la ficha de
  tramitación de la Cámara devolvió HTTP 403 y LeyChile no entregó el texto consolidado;
  la fecha de vigencia no quedó reconfirmada en esa sesión.
- **ISO/IEC 25010:** marco de características de calidad de producto; se utiliza como guía
  para funcionalidad, rendimiento, compatibilidad, usabilidad, seguridad y fiabilidad; no es
  una certificación de Atlas.
- **OWASP Top 10 / ASVS:** guías de riesgos y controles para orientar seguridad web; no se
  declara conformidad completa con ninguna versión.
- **WCAG 2.1 AA:** criterio de referencia de accesibilidad; axe es una comprobación
  automatizada parcial, no certificación WCAG.

### Fuentes oficiales/primarias

1. [BCN, Ley 21.719](https://www.bcn.cl/leychile/navegar?idNorma=1209272), consulta
   2026-12-06.
2. [Diario Oficial, edición 2026-11-23](https://www.diariooficial.interior.gob.cl/edicionelectronica/index.php?date=2026-11-23),
   consulta 2026-12-06; respuesta: no existen publicaciones en esa edición.
3. [Diario Oficial, edición 2026-12-06](https://www.diariooficial.interior.gob.cl/edicionelectronica/index.php?date=2026-12-06),
   consulta 2026-12-06; respuesta: no existen publicaciones en esa edición.
4. OWASP: [Top 10](https://owasp.org/www-project-top-ten/) y
   [ASVS](https://owasp.org/www-project-application-security-verification-standard/).
5. W3C: [WCAG 2.1](https://www.w3.org/TR/WCAG21/).
6. ISO: [ISO/IEC 25010](https://www.iso.org/standard/78176.html).

## 9. Estado de ejecución y trazabilidad

La matriz caso por caso y el estado real están en [casos-prueba-eft.md](./casos-prueba-eft.md).
La clasificación y matriz requisito-caso-evidencia están en
[clasificacion-requerimientos.md](./clasificacion-requerimientos.md). Las tres corridas
válidas de cada herramienta y versión a 150/200 usuarios cumplieron P95 <300 ms en la
comparación del 2026-12-06; los resultados históricos más lentos se conservan y no se
extrapolan a producción. La imagen de la rama tuvo 0 vulnerabilidades y 0 secretos
detectados por Trivy. Gitleaks reportó 4 coincidencias en el historial; dos son el campo
`projectKey` de `.vscode/settings.json` y dos valores históricos de `.env.example`, que
no se clasifican como seguros sin revisión. No se encontraron coincidencias en los
directorios de código, pruebas y documentación escaneados. La grabación de TestCase Studio,
SonarCloud actual y el nuevo run remoto de Actions continúan pendientes.
