# Evidencia externa — CI y SonarCloud (2026-12-07)

Capturas reales de páginas públicas, guardadas el 2026-12-07. No se usó una sesión
personal de SonarCloud ni se alteraron las imágenes.

## SonarCloud — `main`

- Página: <https://sonarcloud.io/project/overview?id=AngelGByte_atlas-is1102&branch=main>
- Captura: [`SONAR_main_2026-12-07.png`](./SONAR_main_2026-12-07.png), 1600 × 1000 px.
- El panel mostró Quality Gate **Passed** y **0 issues** abiertos.
- El overview no muestra el hash del commit dentro de la imagen. Se verificó por la API
  pública (`/api/project_analyses/search?project=AngelGByte_atlas-is1102&branch=main&ps=1`):
  análisis `2026-12-05T03:04:42+0000`, revisión
  `50d1cf5da5a5c623f612d19092d9a2f7208979fd`. Por ello, la captura acredita los valores
  del panel, mientras la respuesta API acredita la revisión.

## GitHub Actions — último run de `main`

- Run: <https://github.com/AngelGByte/atlas-is1102/actions/runs/47471186658>
- Captura: [`ACTIONS_main_2026-12-07.png`](./ACTIONS_main_2026-12-07.png), 1600 × 1000 px.
- Commit `50d1cf5da5a5c623f612d19092d9a2f7208979fd`; estado global **failure**.
- Jobs: `backup-restore`, `dependency-audit`, `test`, `tls`, `security`, `coverage`,
  `gitleaks` y `sonar` terminaron en success; `accessibility` terminó en failure.
- El job `sonar` pasó por la notificación de omisión explícita; sus pasos de análisis no
  se ejecutaron por falta de secretos configurados. No representa un Quality Gate.
- El fallo de accesibilidad registrado en el run se debió a seis flujos que intentaron
  `http://localhost:3333/` cuando la configuración del job levantaba el servidor en el
  puerto 3339; no fue un fallo axe. La selección de tests se corrigió en la rama EFT.

## PR EFT

- El run [47738912766](https://github.com/AngelGByte/atlas-is1102/actions/runs/47738912766)
  terminó en success para el commit `6e6d279f3724c5916bf5ccfd738f849816096c54`.
- El check externo **SonarCloud Code Analysis** terminó en success. La API de Quality
  Gate para el PR #4 respondió **OK**; las condiciones de fiabilidad, seguridad y
  mantenibilidad fueron A, y la densidad de duplicación fue 1.1 % (umbral 3 %).
- Los commits posteriores `752bf15` y `7b27de0` solo actualizaron documentación/evidencia;
  no cambiaron el código analizado.

Las capturas son de las páginas reales y la fecha corresponde a su captura. La imagen de
SonarCloud no muestra el hash; se deja explícita esta limitación en vez de añadirlo
artificialmente sobre la captura.
