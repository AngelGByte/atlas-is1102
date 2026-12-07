# EFT-07 — Rendimiento

- Fecha local: 2026-12-05 (-03:00).
- Rama: `eft-caso-a`; medición del código fuente local actualizado.
- Aplicación: Node.js en Windows, `WEB_CONCURRENCY=2`, `PG_POOL_MAX=10`, puerto 3340.
- Base de datos: PostgreSQL 16 en Docker, puerto 15432.
- Dataset: 500 clientes sintéticos preparados con `node scripts/seed-load-data.js`.
- Endpoint: `GET /api/clients?limit=50&page=1`; un único login sintético por bloque de pruebas.
- Carga: 30 s de rampa, 60 s sostenidos, espera de 1 s por iteración. k6 añade 30 s de rampa descendente.
- k6 2.4.0; Apache JMeter 5.6.3 con Temurin Java 21.0.13. Ambas herramientas y la aplicación corrieron en el mismo equipo.
- Regla de aceptación: P95 <300 ms, errores HTTP <1 %. En ambas herramientas se observaron 0 errores HTTP; las corridas k6 devuelven código 99 cuando incumplen su umbral de P95.

## Corridas iniciales — 2 workers, antes del ajuste de clave

| Herramienta | Usuarios | Muestras | P95 | P99 | Throughput | Errores HTTP | CPU app (% de un núcleo) |
|---|---:|---:|---:|---:|---:|---:|---:|
| k6 | 50 | 4.133 | 357,12 ms | 668,84 ms | 34,33 req/s | 0 | 72,7 % |
| k6 | 150 | 7.326 | 1.890 ms | 2.070 ms | 60,65 req/s | 0 | 135,6 % |
| k6 | 200 | 8.256 | 2.560 ms | 3.040 ms | 68,48 req/s | 0 | 161,7 % |
| JMeter | 50 | 2.052 | 288 ms | 474 ms | 34,1 req/s | 0 | 66,7 % |
| JMeter | 150 | 3.971 | 1.577 ms | 1.864 ms | 64,8 req/s | 0 | 140,8 % |
| JMeter | 200 | 4.369 | 1.735 ms | 1.900 ms | 70,8 req/s | 0 | 152,7 % |

Las salidas completas, muestras JTL y logs se conservan con el sufijo correspondiente
(`k6_*vu_2026-12-05` y `jmeter_*users_2026-12-05`). Los percentiles de JMeter se
calcularon por rango más cercano sobre el campo `elapsed` de cada JTL. La CPU es la suma
del tiempo de CPU de los dos workers Node dividida por el tiempo de pared; es porcentaje
de un núcleo lógico, no porcentaje total de CPU del equipo.

## Ajuste y repetición a 50, 150 y 200

El perfil confirmó que el listado descifra los campos que la tabla muestra (nombre,
empresa, RUT, dirección, correo, teléfono y últimos cuatro dígitos de la cuenta). No
descifra las notas, que no aparecen en la lista. Para evitar recalcular SHA-256 de la
misma clave en cada valor, `getEncryptionKey` conserva la última clave derivada en
memoria y devuelve una copia del buffer. La suite criptográfica valida el cifrado,
descifrado y rechazo de claves distintas.

Cinco perfiles locales de 50 filas dieron estas medianas:

| Variante | SQL mediana | Descifrado mediana | Filas | Bytes JSON |
|---|---:|---:|---:|---:|
| Clave derivada cacheada | 4,915 ms | 14,260 ms | 50 | 13.751 |
| Sin caché de clave derivada | 6,285 ms | 22,989 ms | 50 | 13.751 |

Mediciones detalladas: [perfil con caché](./09_rendimiento_profile_keycache_2026-12-05.csv)
y [perfil sin caché](./09_rendimiento_profile_no_cache_2026-12-05.csv). La diferencia es
de un perfil local de cinco iteraciones; no se presenta como un benchmark independiente.

| Herramienta | Usuarios | Muestras | P95 | P99 | Throughput | Errores HTTP | CPU app (% de un núcleo) |
|---|---:|---:|---:|---:|---:|---:|---:|
| k6 | 50 | 4.370 | 87,35 ms | 150,34 ms | 36,41 req/s | 0 | 64,2 % |
| k6 | 150 | 7.180 | 1.860 ms | 2.270 ms | 59,62 req/s | 0 | 118,3 % |
| k6 | 200 — repetición 1 | 9.043 | 1.780 ms | 1.930 ms | 74,77 req/s | 0 | 160,9 % |
| k6 | 200 — repetición 2 | 8.960 | 2.010 ms | 2.670 ms | 74,25 req/s | 0 | 159,6 % |
| JMeter | 50 | 2.128 | 126 ms | 169 ms | 35,4 req/s | 0 | 61,1 % |
| JMeter | 150 | 3.694 | 1.940 ms | 2.169 ms | 59,5 req/s | 0 | 118,3 % |
| JMeter | 200 — repetición 1 | 4.513 | 1.746 ms | 1.958 ms | 73,3 req/s | 0 | 148,8 % |
| JMeter | 200 — repetición 2 | 4.273 | 2.253 ms | 3.014 ms | 69,0 req/s | 0 | 149,2 % |

**Resultado: no aprobado para P95 <300 ms a 150 ni a 200 usuarios.** Con el ajuste, 50
usuarios sí cumple en ambas herramientas. Las dos repeticiones a 200 continúan por encima
del umbral; la variación entre ellas y entre generadores impide atribuir todo el cambio de
latencia a la caché de clave. Los errores HTTP permanecieron en cero.

## Diagnóstico y límites

- El perfil final (`EXPLAIN ANALYZE`) sobre 504 filas mostró `Seq Scan`, `WindowAgg` y
  ordenación top-N; el plan completo tardó 1,179 ms. No se agregó un índice: la muestra no demuestra que
  mejore el P95, y el costo bajo del plan no explica por sí solo las latencias de segundos.
- El pool permaneció en 10 por proceso (20 conexiones posibles para 2 workers). El
  experimento histórico de EP5 con pool 20 empeoró P95; no se incrementó sin evidencia
  de beneficio.
- Los dos workers acumularon aproximadamente 1,2–1,6 núcleos durante las pruebas de
  concurrencia alta. Esto coincide con saturación de trabajo síncrono, pero no prueba una
  causa única. Para alcanzar el objetivo a 150/200 se requiere evaluar capacidad de CPU y
  una estrategia de lectura que reduzca el trabajo criptográfico sin exponer texto claro.
- La aplicación se ejecutó como proceso Node en el host, no dentro del límite de 2 CPU de
  Compose. La base sí corrió en Docker. Los resultados son comparables dentro de esta
  corrida, pero no deben presentarse como benchmark de producción ni compararse sin
  salvedad con EP5.
- Las tres salidas k6 con `single_worker` se conservaron como intentos exploratorios y se
  excluyeron de las tablas: no usaron la configuración final de dos workers. Los primeros
  intentos JMeter con Java 25 finalizaron sin JTL; no se cuentan. Las corridas válidas se
  ejecutaron con Java 21 y JTL no vacío.

## Evidencias

- [k6 50/150/200](./09_rendimiento_k6_50vu_postopt_2026-12-05.txt),
  [150](./09_rendimiento_k6_150vu_postopt_2026-12-05.txt),
  [200 repetición 1](./09_rendimiento_k6_200vu_postopt_2026-12-05.txt) y
  [200 repetición 2](./09_rendimiento_k6_200vu_postopt_repeat2_2026-12-05.txt).
- [JMeter 50](./09_rendimiento_jmeter_50users_postopt_2026-12-05.txt),
  [150](./09_rendimiento_jmeter_150users_postopt_2026-12-05.txt),
  [200 repetición 1](./09_rendimiento_jmeter_200users_postopt_2026-12-05.txt) y
  [200 repetición 2](./09_rendimiento_jmeter_200users_postopt_repeat2_2026-12-05.txt);
  cada ejecución tiene su `.jtl` y `.log`.
- [Muestras de CPU por corrida](./09_rendimiento_cpu_2026-12-05.csv).
- [Perfil final del listado](./09_rendimiento_profile_final_2026-12-05.txt) y
  [limpieza de los 500 clientes sintéticos](./09_rendimiento_cleanup_2026-12-05.txt).
- El código de prueba k6 es [`scripts/k6-clients.js`](../../../scripts/k6-clients.js);
  el plan JMeter es [`jmeter/atlas-load-test.jmx`](../../../jmeter/atlas-load-test.jmx).

## Comparación controlada main vs. `eft-caso-a`

**Ejecución:** 2026-12-06. Imagen `main` commit `50d1cf5` y rama commit `35e8ba9`;
500 clientes sintéticos en el mismo volumen PostgreSQL; Node 22 + PostgreSQL 16 en Docker;
2 CPU para Atlas, 2 workers, pool 10. Aplicación y base de datos se reiniciaron antes de
cada corrida; se efectuó un login sintético y el token permaneció solo en memoria. El
tráfico medido fue de lectura del listado; cada login puede agregar su evento de auditoría.
k6 y JMeter corrieron secuencialmente en el mismo equipo.

### 150 usuarios — tres corridas por combinación

| Revisión | Herramienta | P95 por corrida (ms) | Mediana P95 (ms) | P99 por corrida (ms) | Mediana P99 (ms) | Throughput mediano (req/s) | CPU mediana (%) | Errores HTTP |
|---|---|---|---:|---|---:|---:|---:|---:|
| main (`50d1cf5`) | k6 | 287; 84,82; 172,94 | 172,94 | 724,48; 252,76; 410,87 | 410,87 | 109,22 | 87,92 | 0 |
| `eft-caso-a` (`35e8ba9`) | k6 | 68,35; 28,94; 21,47 | 28,94 | 154,14; 76,96; 54,32 | 76,96 | 111,09 | 70,31 | 0 |
| main (`50d1cf5`) | JMeter | 117; 417; 164 | 164 | 445; 895; 330 | 445 | 109,15 | 94,86 | 0 |
| `eft-caso-a` (`35e8ba9`) | JMeter | 44; 25; 24 | 25 | 97; 206; 59 | 97 | 111,88 | 66,30 | 0 |

La rama muestra menores medianas de latencia P95 y P99 que `main` a 150 usuarios en esta
matriz; aun así, hay variabilidad en `main`. Las mediciones k6 del baseline tuvieron P95
de 287 y 172,94 ms en dos de tres corridas; JMeter tuvo un P95 de 417 ms en una corrida.
Por tanto, la mediana resume tres observaciones y no elimina los valores que excedieron
300 ms.

### 200 usuarios — tres corridas válidas por combinación

| Revisión | Herramienta | P95 por corrida (ms) | Mediana P95 (ms) | P99 por corrida (ms) | Mediana P99 (ms) | Throughput mediano (req/s) | CPU mediana (%) | Errores HTTP |
|---|---|---|---:|---|---:|---:|---:|---:|
| main (`50d1cf5`) | k6 | 107,50; 44,78; 169,23 | 107,50 | 666,22; 160,01; 383,16 | 383,16 | 145,20 | 121,87 | 0 |
| `eft-caso-a` (`35e8ba9`) | k6 | 35,91; 16,07; 22,58 | 22,58 | 175,43; 54,01; 57,99 | 57,99 | 148,82 | 89,69 | 0 |
| main (`50d1cf5`) | JMeter | 224; 93; 74 | 93 | 370; 257; 225 | 257 | 146,71 | 113,03 | 0 |
| `eft-caso-a` (`35e8ba9`) | JMeter | 90; 84; 29 | 84 | 264; 169; 58 | 169 | 147,17 | 98,38 | 0 |

Las tres corridas válidas de cada herramienta y revisión cumplieron P95 <300 ms y no
registraron errores HTTP. La rama tuvo menor mediana P95/P99 y CPU que `main` en esta
matriz; a 200 usuarios la mejora de throughput fue pequeña. P99 de k6 en `main` conserva
dos colas largas (666,22 y 383,16 ms), aunque el P95 cumplió el criterio.

**Intento adicional no contabilizado:** un primer intento de `main`/k6/200 cruzó el umbral
`http_req_duration p(95)<300`; PowerShell convirtió el mensaje de stderr de k6 en error
antes de guardar la salida/percentil. Se preservó como `*_run2_interrupted_*` y se repitió
la corrida; la corrida válida 2 registró P95 44,78 ms. No se asigna un percentil al intento
interrumpido.

## Comparación EP5

EP5 informó a 200 usuarios k6 P95 419,92 ms y JMeter 154 ms, con una advertencia de
incumplimiento consistente del objetivo. En esta iteración el P95 a 200 quedó entre
1,746–2,560 ms en las mediciones previas al ajuste y entre 1,746–2,253 ms en las
repeticiones posteriores. El entorno de ejecución difiere, por lo que las cifras se
reportan como nuevas mediciones locales, no como una regresión causal respecto de EP5.

Secciones vinculadas: informe 3 (ajustes del plan), 5 (ejecución), 6 (resultados y
evidencias); presentación, bloques 3 (reajustes de las pruebas) y 5 (propuestas de mejora).
