# Guion manual — TestCase Studio en Edge

**Propósito:** facilitar la grabación manual de seis flujos por el equipo EFT. Este archivo
es un guion, no una grabación ni evidencia de que los flujos se hayan ejecutado con la
extensión. La evidencia existente de Playwright se mantiene etiquetada como equivalente.

## Preparación segura

1. Usar únicamente la instalación de laboratorio local de Atlas, no un sitio externo.
2. Confirmar que la base contiene solo registros de prueba o usar valores únicos de correo
   `example.cl`.
3. Obtener las credenciales locales desde el `.env` del laboratorio; no copiarlas aquí, a
   capturas, videos, exports ni al repositorio.
4. Comprobar que la extensión TestCase Studio de Edge está disponible y fijada. Si su panel
   no graba un paso, documentar la limitación sin simularlo.
5. Iniciar una grabación independiente para cada TC y cerrar la grabación antes del siguiente.
6. Revisar visualmente capturas y videos para excluir contraseñas, tokens, cookies y datos
   fuera del set sintético.

## Flujos a grabar

### TC-01 — Login inválido y válido (DER-RF-01, DER-SEG-01)

- Abrir login; correo: `admin@atlas.cl`; introducir una contraseña deliberadamente incorrecta.
- Enviar; esperado: mensaje genérico de credenciales inválidas y permanencia en login.
- Sustituir por la contraseña autorizada del laboratorio (no registrarla/exportarla).
- Enviar; esperado: panel de administrador.
- Evidencia: lista de pasos del panel, resultado visible, export si la extensión lo permite.

### TC-02 — Crear cliente con datos sintéticos (DER-RF-02/03, DER-SEG-03)

- Nombre: `Cliente EFT TC02`; empresa: `Empresa Demo`; RUT: `76.123.456-7`;
  dirección: `Av. Prueba 123, Santiago`; correo único: `eft-tc02-<fecha>@example.cl`;
  teléfono: `+56911112222`; riesgo medio; activo; cuenta sintética `001234567890`.
- Guardar; esperado: cliente en la lista, cuenta presentada solo como últimos cuatro dígitos
  `7890`, dirección visible solo para rol autorizado.
- Eliminar/limpiar el registro únicamente según el procedimiento autorizado del laboratorio.

### TC-03 — Correo inválido con otros campos válidos (DER-SEG-02)

- Iniciar con cliente nuevo y todos los datos válidos del TC-02, salvo correo `correo-invalido`.
- Enviar; esperado: mensaje claro de validación y ningún cliente nuevo en la lista.
- Confirmar en la lista/estado persistido por el procedimiento del laboratorio.

### TC-04 — Editor sin permiso de escritura (DER-SEG-01)

- Usar una cuenta editor de laboratorio ya provisionada y autorizada; no crear una cuenta
  permanente como parte de esta grabación sin autorización.
- Iniciar sesión y abrir Clientes; esperado: lectura permitida.
- Intentar crear o eliminar un cliente sintético; esperado: control de UI o respuesta 403,
  sin modificación persistida.
- Si no existe cuenta editor, detener este flujo y registrar “No ejecutado: precondición no
  disponible”.

### TC-05 — Crear contrato de prueba (DER-RF-04)

- Como administrador, escoger un cliente de prueba.
- Crear contrato con número único `EFT-TC05-<fecha>`, título `Contrato sintético EFT`,
  monto cero o valor de prueba, fechas ordenadas y encargado `Equipo EFT`.
- Guardar; esperado: contrato aparece en la lista vinculado al cliente.

### TC-06 — Revisar auditoría y alertas (DER-RF-06, DER-SEG-05/06)

- Como administrador, abrir Auditoría después de los flujos aprobados.
- Aplicar filtro a una acción pertinente; verificar actor, acción y hora.
- Si se ejecutó una acción de seguridad en un entorno aislado, localizar alerta por tipo y
  severidad; no provocar fallos repetidos en una instancia compartida.
- Esperado: eventos visibles con actor y fecha; ausencia de evidencia se registra como tal.

## Archivos esperados por grabación

`TC-0X_pasos.png` (captura real del panel de la extensión), `TC-0X_resultado.png` (Atlas con
resultado), export original si la versión lo permite y video opcional. Fechar cada archivo y
anotar los nombres en `RESULTADOS.md`. No reutilizar capturas de Atlas como si fueran del
panel de la extensión ni generar listas de pasos ficticias.
