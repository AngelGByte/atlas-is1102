# Registro de defectos y reevaluación EFT

Los commits indicados para DEF-01 a DEF-08 son los cierres históricos registrados en
el repositorio; no se modificaron durante esta revisión. DEF-09 corresponde al
rendimiento del listado. La mitigación histórica con `node:cluster` redujo el cuello de
botella de un proceso, pero la medición EFT-07 vuelve a encontrar el P95 sobre el objetivo;
DEF-09 permanece abierto. Los análisis Sonar históricos no se consideran revalidados
cuando el servicio no se ejecutó.

| ID | Hallazgo y causa | Corrección | Commit de cierre | Regresión y evidencia |
|---|---|---|---|---|
| DEF-01 | `docker-compose.yml` permitía credenciales/secretos predeterminados por configuración permisiva. | Compose exige valores explícitos para credenciales y secretos y se eliminó la contraseña administrativa por defecto. | `c3e3d4a` | Inspección de `docker-compose.yml:7,25,27-31`; [`final/A-reconfirmacion-2026-11-21.txt`](./evidencias/final/A-reconfirmacion-2026-11-21.txt). Sonar no se ejecutó; no se afirma que sus hallazgos hayan desaparecido. |
| DEF-02 | `npm ci` podía ejecutar scripts de instalación de dependencias durante el build de la imagen. | Dockerfile usa `npm ci --omit=dev --ignore-scripts`; la imagen final no conserva npm/npx. | `d529b65` | Build de imagen y Trivy: 0 HIGH/CRITICAL, [`final/B2-docker-build-2026-11-21.txt`](./evidencias/final/B2-docker-build-2026-11-21.txt), [`final/B2-trivy-highcritical-2026-11-21.txt`](./evidencias/final/B2-trivy-highcritical-2026-11-21.txt). Inspección `Dockerfile:5` en [`final/A-reconfirmacion-2026-11-21.txt`](./evidencias/final/A-reconfirmacion-2026-11-21.txt). Sonar no revalidó la regla histórica. |
| DEF-03 | IDs no numéricos llegaban a la consulta y podían provocar HTTP 500; faltaba validación común. | `app.param('id', ...)` valida los IDs de ruta antes de ejecutar handlers y devuelve 400 ante formato inválido. | `ba8bf95` | Integración Node 9/9, cero omitidas; inspección `src/server.js:253`, [`final/A-reconfirmacion-2026-11-21.txt`](./evidencias/final/A-reconfirmacion-2026-11-21.txt). |
| DEF-04 | El error del parser JSON exponía detalles internos al cliente. | El middleware transforma `entity.parse.failed` en una respuesta genérica 400. | `0ab36fd` | Seguridad dinámica 19/19 e inspección `src/server.js:619-620`, [`final/A-reconfirmacion-2026-11-21.txt`](./evidencias/final/A-reconfirmacion-2026-11-21.txt). |
| DEF-05 | La prueba criptográfica fallaba de forma no determinista (~1,58 %); el defecto estaba en la prueba, no en AES-GCM. | Se corrigió la aserción de la prueba para no depender de una transformación aleatoria del ciphertext; no se atribuye una corrección al algoritmo de cifrado. | `df01ae9` | 300 ejecuciones reales de `node --test test/crypto.test.js`, 0 fallos; salida completa en [`final/A-reconfirmacion-2026-11-21.txt`](./evidencias/final/A-reconfirmacion-2026-11-21.txt). |
| DEF-06 | La dependencia de desarrollo c8 estaba asociada a vulnerabilidades moderadas en el historial. | Se actualizó c8 y se mantienen las auditorías de dependencias como controles. | `6804a51` | En esta revisión, `npm audit` y `npm audit --omit=dev` reportaron 0 vulnerabilidades; [`final/A-reconfirmacion-2026-11-21.txt`](./evidencias/final/A-reconfirmacion-2026-11-21.txt). |
| DEF-07 | CI podía omitir integración al no tener PostgreSQL disponible o permitir pruebas omitidas. | Workflow inicia PostgreSQL 16, inicializa el esquema y ejecuta integración obligatoria. | `3e24cea`, `4a00585` | El run actual de esta rama [44948089169](https://github.com/AngelGByte/atlas-is1102/actions/runs/44948089169), commit `8040a2d`, terminó success; `test` y `coverage` usaron PostgreSQL y el resto de jobs de calidad aprobó. Sonar informó una omisión explícita por falta de secretos, no un análisis aprobado. |
| DEF-08 | No había terminación TLS configurada para el despliegue. | Se añadió Caddy para TLS de laboratorio, redirección HTTP→HTTPS y pruebas dedicadas. | `2dd4dc0` | TLS 3/3, cero omitidas, en el stack aislado; [`final/B3-tls-2026-11-21.txt`](./evidencias/final/B3-tls-2026-11-21.txt). No acredita certificado público. |
| DEF-09 | El listado paginado excedía el objetivo P95 <300 ms a 200 usuarios; inicialmente la instancia Node de un solo proceso saturaba un núcleo. | Se añadió escalado con `node:cluster`, `WEB_CONCURRENCY` limitado por los CPU asignados, 2 CPU en Compose y reinicio/cierre ordenado. Los 10 intentos fallidos de login por 15 min ahora se comparten mediante contador atómico PostgreSQL; S-18 verifica 429 en el intento 11 entre procesos. La evaluación EFT-07 y el estado abierto se detallan abajo. | `c11d9c8` (`feat: escala Atlas con cluster y rate limit PostgreSQL compartido`), mitigación parcial histórica. | EP5 midió a 200 usuarios k6 P95/P99 419.92/710.15 ms y JMeter 154/394 ms. EFT-07 volvió a exceder 300 ms a 150 y 200; el estado actual y sus métricas se registran en [`evidencias/09_rendimiento/RESULTADOS.md`](./evidencias/09_rendimiento/RESULTADOS.md). |

El máximo histórico de 4,64 s permanece **indeterminado** salvo que una medición nueva
correlacione de forma suficiente espera de pool, GC o arranque en frío con la latencia.
La omisión de Sonar no es una regresión aprobada ni evidencia de que sus hallazgos
originales se hayan resuelto.

## Reevaluación EFT-07 — DEF-09 permanece abierto

| ID | Descripción | CWE | OWASP Top 10 | CVSS 3.1 | Severidad | Causa observada | Corrección/estado | Commit | Prueba de regresión y evidencia |
|---|---|---|---|---:|---|---|---|---|---|
| DEF-09 | El listado de clientes supera P95 <300 ms bajo concurrencia autenticada: en la repetición optimizada a 200 usuarios, k6 midió 1.780 y 2.010 ms; JMeter 1.746 y 2.253 ms. No hubo errores HTTP. | CWE-400 — Uncontrolled Resource Consumption | OWASP API Security Top 10 2023: API4 Unrestricted Resource Consumption | 4.3 — `AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:N/A:L` | Media (rating orientativo; requiere autenticación) | Trabajo síncrono de descifrado por fila y CPU de workers elevada; el plan SQL final tardó 1,179 ms. Las muestras no prueban una causa exclusiva. | Se cacheó la clave AES derivada, reduciendo la mediana de descifrado del perfil local de 22,989 a 14,260 ms por página de 50 filas. El P95 de carga sigue incumplido; no se agregó índice ni se aumentó el pool porque las mediciones no lo justifican. DEF-09 abierto; requiere evaluar capacidad de CPU y reducir trabajo criptográfico sin exponer texto claro. | `35e8ba9` (`test(EFT-07): optimize and measure client-list performance`). | Carga real k6/JMeter a 50, 150 y 200 usuarios, con dos repeticiones posteriores a 200, 0 errores HTTP; ver [`evidencias/09_rendimiento/RESULTADOS.md`](./evidencias/09_rendimiento/RESULTADOS.md), JTL y salidas asociadas. |

El CVSS es una valoración orientativa de impacto de disponibilidad para un endpoint
autenticado, no una afirmación de explotación confirmada. La prueba demuestra degradación
de latencia bajo carga sintética controlada; no demuestra que un actor remoto pueda
alcanzar ese volumen en un despliegue real.
