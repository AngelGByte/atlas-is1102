# Seguridad dinámica — EFT Atlas

**Corte documental:** 2026-12-06.  
**Entorno:** datos sintéticos, PostgreSQL local y secretos de laboratorio excluidos de los
artefactos. No es una evaluación de penetración ni certificación.

## Suite S-00 a S-18

- **Ejecución registrada:** 2026-12-05.
- **Comando:** `npm.cmd run test:security`.
- **Resultado real:** 19/19 aprobadas, 0 fallidas.
- **Evidencia:** [`04_EFT_test-security_2026-12-05.txt`](../04_ejecucion_automatizada/04_EFT_test-security_2026-12-05.txt).
- Incluye cabeceras, autenticación sin token, JWT malformado/forjado/expirado, inyección en
  login, validación de JSON, límite de payload, IDs de ruta, XSS como texto, formato de
  respuesta y rate limit distribuido (intento 11 devuelve 429).

## Integración API — documentos, permisos y auditoría

En la ejecución `npm test` del 2026-12-05 el test Node informó 11/11 aprobadas, 0 fallidas y
0 omitidas. El caso de integración cubre:

| Riesgo/caso | Resultado observado |
|---|---|
| Editor intenta crear cliente, exportar, subir PDF, descargar PDF o modificar bloqueos | Operaciones de escritura protegidas responden 403; lectura autorizada responde 200. |
| Archivo ejecutable con extensión `.pdf` | Firma `MZ` rechazada con 400. |
| PDF sobre 5 MiB | Rechazo 413. |
| Subida/descarga sin autenticación | Rechazo 401. |
| Editor descarga archivo | Rechazo 403. |
| Nombre con `../../` | Nombre saneado a `contrato-sintetico.pdf`. |
| Archivo PDF almacenado | Contenido en disco cifrado; no aparece la firma `%PDF-` ni el texto plano. |
| Descarga admin autorizada | Respuesta `application/pdf`; los bytes coinciden con el PDF sintético; auditoría registra `upload` y `download`. |
| Cuenta bancaria de cliente | La lista presenta solo los últimos cuatro dígitos; la exportación no incluye el número completo. |
| Dirección personal | Respuesta autorizada y exportación incluyen la dirección de prueba; columna persistida está cifrada. |
| Eventos de alerta | Se consultan alertas de fallos de login, rate limit, token inválido/expirado y acceso denegado con filtros de tipo/severidad. |

La integración registra además una excepción de base de datos simulada (`detalle interno
simulado`) en stderr para comprobar que la respuesta HTTP 500 no revela el detalle. Esa
traza es salida de diagnóstico deliberada del test y no representa un hallazgo real ni
secreto.

## Búsqueda contra inyección

El escenario E2E `EFT-04` crea un cliente con correo sintético, lo encuentra mediante la
búsqueda por texto y envía el payload `' OR '1'='1`; espera “No hay coincidencias.” y
comprueba que no se envía una consulta adicional a la API. La ejecución Playwright
(equivalente) del 2026-12-06 terminó con 7/7 aprobadas e incluye este caso.

## Límites

- Las verificaciones son pruebas automatizadas localizadas en la aplicación; no prueban una
  capacidad de abuso en producción.
- El flujo manual TestCase Studio no se reemplaza por Playwright.
- No se utilizaron datos reales ni se guardaron credenciales, cookies o tokens en las salidas.
