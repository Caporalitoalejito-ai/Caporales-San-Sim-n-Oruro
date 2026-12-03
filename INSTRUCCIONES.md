# CAPORALES SAN SIMON ORURO — proyecto inicial

Este paquete contiene el código fuente de una primera versión web adaptable a móviles (React + Vite + Supabase).

## Qué incluye
- Acceso mediante correo y contraseña.
- Roles previstos: coordinación general, coordinación de filial y fraterno.
- Filiales: Madrid, Bilbao, Valencia y Barcelona.
- Solicitudes de inscripción con nombre, DNI, firma indicada, fecha de nacimiento, talla, teléfono, fecha de inscripción, grupo y puesto.
- Modalidad de menor con datos del padre/madre/tutor y casilla de autorización.
- Revisión y aprobación/rechazo de solicitudes.
- Políticas de seguridad en base de datos (RLS) para limitar la visibilidad por filial.

## Importante antes de usar
Esta es una base inicial de desarrollo, NO una aplicación publicada ni auditada. No cargues DNI, teléfonos ni datos de menores reales hasta:
1. Crear y configurar el proyecto de base de datos.
2. Revisar y probar todas las políticas de acceso con cuentas de prueba de cada rol.
3. Preparar aviso de privacidad, base jurídica, retención y procedimiento para ejercer derechos.
4. Definir una forma de firma válida. El campo “firma indicada” de esta versión NO es una firma manuscrita ni una autorización legal suficiente por sí sola.
5. Revisar requisitos de protección de datos aplicables en España/UE, especialmente para menores.

## Requisitos
- Node.js 20 o superior.
- Cuenta Supabase (empezar en el plan gratuito; comprobar condiciones vigentes antes de crear proyecto).
- Cuenta de alojamiento web estático (por ejemplo, Vercel o Netlify en plan gratuito; comprobar condiciones vigentes antes de publicar).

No se necesita tarjeta para trabajar localmente. No introduzcas una tarjeta ni aceptes un plan de pago si el servicio te lo solicita.

## Ejecutar en tu ordenador
1. Instala Node.js 20+.
2. Descomprime el ZIP.
3. En esta carpeta ejecuta `npm install`.
4. Crea un archivo `.env` a partir de `.env.example`.
5. Añade la URL del proyecto Supabase y la clave pública `anon` (nunca una clave `service_role`).
6. Ejecuta `npm run dev`.

## Configurar Supabase
1. Crea un proyecto nuevo en Supabase usando el plan gratuito, si sigue disponible en tu región.
2. En SQL Editor ejecuta `supabase/schema.sql`.
3. En Authentication configura el método de acceso y la confirmación de correo.
4. Crea usuarios de prueba.
5. Asigna manualmente en `profiles` los roles y filiales de prueba.
   - general_admin: filial NULL
   - filial_coordinator: una filial
   - member: filial correspondiente
6. Prueba que un coordinador de Madrid no pueda leer datos de Bilbao y que un fraterno no pueda leer fichas ajenas.

## Limitaciones conocidas de esta primera entrega
- La creación de cuenta usa correo y contraseña como credenciales; el correo es un dato de acceso, no un campo adicional de la ficha.
- La pantalla de inscripción requiere sesión. El flujo público de preinscripción/alta con invitación debe configurarse antes de abrirlo a todos.
- La revisión de solicitudes está implementada; la conversión automática de solicitud aprobada a ficha definitiva de integrante está pendiente.
- La protección de perfiles y los permisos deben probarse antes de uso real.
- Notificaciones push/email automáticas, fotos oficiales, calendario, ensayos, formaciones, vestuario y pagos quedan para siguientes fases.
- La firma escrita en un campo de texto es solo un dato declarativo, no una firma electrónica cualificada ni manuscrita.

## Variables de entorno
Copia `.env.example` como `.env`:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Nunca publiques contraseñas, tokens ni claves `service_role`.
