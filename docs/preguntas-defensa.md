# Preguntas de defensa EFT — Atlas

Respuestas breves basadas en resultados y límites registrados al 2026-12-06. Los requisitos
`DER-*` fueron derivados del encargo; no se encontró ERS en `docs/`.

## Rol de calidad y estrategia

1. **¿Por qué se repite el control de calidad?** Atlas recibió cambios funcionales y correcciones; la iteración debe comprobar regresión, seguridad y compatibilidad del estado actual.
2. **¿Qué hace QA frente a desarrollo?** Define criterios verificables, recopila evidencia reproducible, detecta brechas y comunica riesgos; no sustituye la aprobación del responsable.
3. **¿Cuál es el alcance?** Clientes, contratos/PDF, autenticación, roles, auditoría/alertas, accesibilidad, compatibilidad, dependencias y rendimiento local.
4. **¿Qué significa un criterio de salida?** Una condición previa para declarar el ciclo terminado, no una afirmación automática de producción o cumplimiento legal.
5. **¿Qué significa P95?** El 95% de las observaciones tiene latencia igual o inferior a ese percentil; no representa la media ni garantiza latencia a cada usuario.
6. **¿Por qué se usan datos sintéticos?** El modelo incluye datos sensibles; las pruebas no necesitan exponer datos de personas reales.

## Tipos de prueba y trazabilidad

7. **¿Qué diferencia hay entre unidad e integración?** Unidad verifica componentes aislados; integración verifica su interacción, por ejemplo API, autorización y PostgreSQL.
8. **¿Qué demuestra una prueba negativa?** Que una entrada o acción fuera de regla es rechazada de la forma esperada y no produce un efecto no autorizado.
9. **¿Cómo se traza un requisito sin ERS?** Se etiqueta `DER-RF`, `DER-NFR`, `DER-SEG` o `DER-NOR` y se vincula a caso/evidencia; no se atribuye al ERS.
10. **¿Por qué mantener casos no ejecutados?** Distingue la ausencia de evidencia de un resultado aprobado y permite identificar precondiciones faltantes.
11. **¿Qué aportó Playwright?** Automatización repetible de UI y compatibilidad; no se presenta como grabación de TestCase Studio.
12. **¿Qué aporta TestCase Studio?** Captura manual del recorrido mediante su extensión; solo una grabación real sirve como evidencia de esa herramienta.

## Seguridad, calidad y normativa

13. **¿Cómo se protege la dirección?** Se cifra en persistencia y se comprueba su uso en las pruebas de integración; el cifrado no reemplaza autorización ni minimización.
14. **¿Qué controles tiene la carga PDF?** Tipo MIME, firma `%PDF`, tamaño máximo, nombre saneado, almacenamiento privado cifrado, descarga autorizada y auditoría.
15. **¿Qué evita una consulta parametrizada?** Que una entrada se interprete como parte de la estructura SQL; la prueba con payload no debe alterar el resultado.
16. **¿Qué cubre la alerta 429?** Detecta eventos de límite de solicitudes; la suite dinámica registró S-18 y 19/19 verificaciones aprobadas.
17. **¿Qué significa cifrado AES-GCM?** Cifrado autenticado que verifica integridad; el manejo de clave, rotación y custodia siguen siendo responsabilidades operativas.
18. **¿Qué implica una cobertura de 78,89%?** El porcentaje de líneas ejecutadas en esa suite; no implica que 78,89% de requisitos o riesgos estén cubiertos.
19. **¿Qué aporta axe?** Detecta clases automatizables de problemas WCAG en las vistas probadas; no certifica accesibilidad completa.
20. **¿Qué se probó para WCAG?** Vistas y tamaños indicados en resultados: texto base, foco, áreas táctiles y ausencia de axe serious/critical, dentro del alcance registrado.
21. **¿Se puede afirmar que Atlas cumple Ley 21.719?** No. La matriz documental encuentra capacidades y brechas; no es dictamen ni auditoría legal.
22. **¿Está vigente la postergación a 2027?** No se confirmó en la edición de Diario Oficial consultada; debe verificarse la publicación oficial y el texto consolidado antes de afirmarlo.
23. **¿Qué significa mapear OWASP?** Relacionar controles con riesgos de una guía; no equivale a certificar conformidad con OWASP ASVS.

## Defectos, herramientas y cifras

24. **¿Qué es DEF-09?** Riesgo histórico de latencia del listado. La matriz controlada del 2026-12-06 cumplió P95 <300 ms en las tres corridas válidas por herramienta y versión a 150/200 usuarios; se cierra solo para ese perfil local.
25. **¿Qué CWE se asignó a DEF-09?** CWE-400, consumo de recursos no controlado, como clasificación orientativa de disponibilidad.
26. **¿Por qué CVSS 4.3 es orientativo?** Es una valoración de riesgo bajo supuestos de un endpoint autenticado; no prueba explotación real y debe revisarse con evidencia del despliegue.
27. **¿Qué hizo la caché criptográfica?** Reutiliza la clave derivada para no recalcular SHA-256 por valor; devuelve una copia del buffer para evitar mutación compartida.
28. **¿Qué cifra de cobertura se obtuvo?** 78,89% líneas/sentencias, 84,09% funciones y 80,13% ramas en la ejecución con integración habilitada.
29. **¿Qué pasó con npm audit?** La ejecución registrada reportó cero vulnerabilidades.
30. **¿Qué verificó seguridad dinámica?** 19 de 19 comprobaciones, incluyendo cabeceras, JWT inválido/expirado, inyección en login, payload XSS como texto y rate limit.
31. **¿Cuántas combinaciones de compatibilidad se probaron?** 16: cuatro motores por cuatro viewports; 4 pruebas de navegador y 52 capturas en la corrida reportada.
32. **¿Cumplió rendimiento?** En EFT-07 todas las corridas válidas de rama y main a 150/200 cumplieron P95 <300 ms salvo una corrida JMeter de main a 150 usuarios (417 ms). La rama cumplió todas las corridas; resultados locales, no garantía productiva.
33. **¿Por qué usar k6 y JMeter?** Generan carga con implementaciones distintas; coincidencia entre herramientas puede fortalecer una observación, no eliminar sesgo del equipo local.
34. **¿Qué limitación tiene medir aplicación y generador en la misma máquina?** Compiten por CPU y recursos; la métrica representa un ensayo local y no se extrapola al entorno productivo.
35. **¿Qué significa `npm test` 11/11?** Las 11 pruebas Node completaron sin omitidas en la última captura de regresión; es una ejecución concreta, no una prueba formal de todas las funciones.
36. **¿Qué falta de TestCase Studio?** Una grabación auténtica completa por flujo con captura del panel de pasos; TC-01 solo registró parcialmente navegación/campos. Playwright no se atribuye a la extensión.

## Mantenimiento y operación

37. **¿Cómo se mantiene la matriz?** Vinculando cambios del producto con IDs derivados, casos automatizados, evidencia versionada y estado vigente.
38. **¿Qué revisar antes de release?** Defectos abiertos, migraciones, secretos, dependencias, roles, restauración, rendimiento, accesibilidad y aprobación de responsables.
39. **¿Por qué preservar auditoría?** Permite atribuir operaciones y revisar acciones; su retención y acceso deben definirse con la entidad responsable.
40. **¿Cuál es la recomendación inmediata?** Revisar en privado las dos coincidencias históricas de secretos, completar grabaciones manuales y actualizar SonarCloud/Actions antes de afirmar “100% OK”.
41. **¿Qué fue DEF-01?** Una configuración permitía secretos/credenciales predeterminados; el cierre histórico hizo obligatorios los valores y retiró la contraseña por defecto. No demuestra por sí solo que el despliegue actual esté bien configurado.
42. **¿Qué fue DEF-02?** El build podía ejecutar scripts de instalación de dependencias; Dockerfile pasó a `npm ci --omit=dev --ignore-scripts` y la imagen final no conserva npm/npx.
43. **¿Qué fue DEF-03?** IDs de ruta no validados podían causar errores 500; el validador de parámetros responde 400 para IDs con formato inválido.
44. **¿Qué fue DEF-04?** Un JSON malformado podía exponer detalles del parser; el middleware ahora responde con un mensaje genérico 400, verificado por integración y seguridad.
45. **¿Qué fue DEF-05?** La prueba criptográfica era probabilísticamente inestable (~1,58% de fallos); se corrigió la aserción, no AES-GCM. El registro histórico informa 300 ejecuciones sin fallos.
46. **¿Qué fue DEF-06?** Una versión de c8 de desarrollo tenía vulnerabilidades moderadas en el historial; se actualizó y las auditorías registradas reportaron cero vulnerabilidades.
47. **¿Qué fue DEF-07?** CI podía omitir integración sin PostgreSQL o tolerar pruebas omitidas; el workflow se ajustó para iniciar PostgreSQL e integración obligatoria. Sonar omitido por falta de secretos no equivale a análisis aprobado.
48. **¿Qué fue DEF-08?** El despliegue no tenía terminación TLS; se agregó Caddy y pruebas TLS locales. La CA de laboratorio no acredita un certificado público.
49. **¿Qué fue DEF-10?** El job de accesibilidad seleccionaba pruebas funcionales en otro puerto; Playwright se limitó a `accessibility.spec.js`. La suite local pasó 12/12; un run remoto nuevo aún debe confirmar el ajuste.
50. **¿Qué fue DEF-11?** El editor veía botones de escritura aunque la API rechazaba las acciones. La UI ahora los oculta y TC-04 confirmó POST/DELETE 403; no hubo bypass.
51. **¿Qué fue DEF-12?** Gitleaks detectó cuatro coincidencias históricas; dos son `projectKey` y dos valores de `.env.example`. No se divulgaron ni clasificaron como seguros; se debe revisar en privado y rotar si fueron usados.
52. **¿Qué halló Trivy?** La imagen local analizada con Trivy 0.76.2 tenía 19 paquetes OS y 101 Node; se detectaron 0 vulnerabilidades y 0 secretos. El resultado solo aplica a esa imagen y base de datos.
