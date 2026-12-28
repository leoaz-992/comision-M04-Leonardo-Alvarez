# Política de seguridad

## Versiones soportadas

Se da soporte de seguridad a la rama principal del repositorio y al despliegue
vigente de viajapp.

## Reportar una vulnerabilidad

**No abras un issue público con detalles de una vulnerabilidad.**

Usá la opción **Report a vulnerability** de GitHub Security Advisories del
repositorio (pestaña *Security* → *Advisories*). Si no está disponible, contactá
al mantenedor por LinkedIn y coordiná un canal privado.

Incluí, en lo posible:

- Descripción del problema y su impacto.
- Pasos para reproducirlo o una prueba de concepto.
- Versión, commit o entorno afectado.
- Cualquier mitigación que hayas identificado.

No incluyas datos reales de usuarios, credenciales ni información sensible en
la prueba de concepto.

## Alcance

Se consideran dentro del alcance, entre otros:

- Toma de control de cuentas o elevación de privilegios.
- Acceso, edición o borrado de recursos de otros usuarios.
- CSRF, XSS, inyección o path traversal.
- Exposición de secretos, tokens o datos personales.
- Configuraciones inseguras de cookies, CORS, cabeceras o rate limiting.

Quedan fuera del alcance los avisos de dependencias que solo afectan al entorno
de desarrollo y no al bundle de producción, salvo que sean explotables en el
despliegue.

## Respuesta

El mantenedor confirmará la recepción, evaluará el impacto y coordinará la
corrección y la divulgación responsable. Se pide no publicar detalles hasta que
exista un arreglo disponible.
