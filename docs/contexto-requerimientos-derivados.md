# Fuente de requisitos EFT — Atlas, Caso A

**Fecha de consolidación:** 2026-12-06.  
**Origen:** encargo EFT Caso A y aclaraciones del equipo recibidas en esta conversación.  
**ERS:** no se encontró un documento de especificación de requerimientos (ERS) en `docs/`;
no se generan ni se citan extractos ficticios.

El encargo identifica Atlas como sistema de gestión para clientes y contratos en Chile.
Los datos que el sistema puede tratar incluyen nombre, RUT, dirección, contratos,
documentos PDF y datos financieros. Los módulos descritos son autenticación, gestión de
clientes (crear, editar, eliminar y buscar), contratos/documentos, auditoría y alertas de
seguridad. Se solicita uso en computadores, laptops, tablets y móviles, con atención a
desempeño, accesibilidad para personas mayores y control de calidad/seguridad tras cambios
del producto.

## Alcance derivado para esta iteración

1. Verificar dirección de cliente, cifrado, validación, interfaz, exportación y pruebas.
2. Verificar documentos PDF: MIME y firma, tamaño máximo de 5 MiB, nombre saneado,
   protección contra traversal, almacenamiento privado cifrado, descarga autorizada y
   auditoría.
3. Verificar alertas para fallos repetidos de autenticación, rate limit, acceso denegado y
   tokens inválidos/expirados; comprobar consulta y filtrado en auditoría.
4. Verificar búsqueda contra entradas de inyección.
5. Evaluar WCAG 2.1 AA con axe y comprobaciones de teclado, foco, tipografía, controles y
   adaptación de viewport; no declarar certificación.
6. Ejecutar compatibilidad en Chromium, Firefox, WebKit y Edge (`msedge`) y las dimensiones
   solicitadas.
7. Medir carga con k6 y JMeter a 50, 150 y 200 usuarios; informar percentiles y errores sin
   extrapolar resultados locales a producción.
8. Mantener defectos con CWE, categoría OWASP, CVSS v3.1, severidad, causa, mitigación y
   regresión cuando exista evidencia suficiente.

## Convención de IDs

Los IDs de `clasificacion-requerimientos.md` (`DER-RF`, `DER-NFR`, `DER-SEG`, `DER-NOR`)
son requisitos **derivados del encargo**, no IDs textuales de una ERS. `casos-prueba-eft.md`
vincula esos requisitos a pruebas y evidencia con estados reales. Todo caso no ejecutado,
parcial o afectado por una precondición ausente se mantiene como tal.

Los autores, sección académica, integrantes y docentes consignados por el equipo son
contexto proporcionado por el usuario; no se usan como datos de prueba. Los casos técnicos
utilizan solo registros y valores sintéticos.
