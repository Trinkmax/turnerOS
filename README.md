# turnerOS — Turnero multitenant para barberías

**turnerOS** es un SaaS de turnos online. Cualquier barbero se crea una cuenta, carga su
marca (logo sin fondo, fotos, videos), sus servicios, su ubicación y sus horarios, y obtiene
su propio turnero público en **`turneros.net/su-nombre`**. Los clientes reservan solos, 24/7,
y confirman por WhatsApp.

Producto de **studios.system**. Los barberos pagan **$15.000/mes** enviando el comprobante por
WhatsApp; vos (el operador) los activás desde la consola `/admin`.

Stack: **Next.js 15** (App Router) · **React 19** · **Tailwind CSS v4** · **Supabase**
(Postgres + Auth + Realtime + Storage).

---

## 🗺️ Rutas

| Ruta | Qué es | Acceso |
|---|---|---|
| `/` | Landing de turnerOS (venta, precio, "Creá tu turnero") | Público |
| `/signup` | Alta de barbero (elige su link, con chequeo de disponibilidad en vivo) | Público |
| `/login` | Ingreso de barberos y del operador | Público |
| `/pago` | Post-registro: enviar comprobante a **studios.system** por WhatsApp | Barbero |
| `/panel` | Panel del barbero: **Turnos · Servicios · Horarios · Marca** | Barbero |
| `/[slug]` | Turnero público del barbero (su marca; logo turnerOS **solo en el footer**) | Público |
| `/admin` | Consola de operador (studios.system): activar/suspender barberos | Solo operador |

El logo de turnerOS **no aparece** en la página del barbero salvo en el footer ("Hecho con turnerOS").

---

## ⚠️ Paso obligatorio: desactivar la confirmación por email (1 minuto)

Por defecto Supabase pide confirmar el email al registrarse, y su servicio de mail está muy
limitado. Como la activación de cuentas es **manual por pago** (no hace falta verificar el mail),
conviene desactivarlo para que el alta sea sin fricción:

> Supabase → **Authentication → Sign In / Providers → Email** → desactivá **"Confirm email"** → Save.

Con eso, al registrarse el barbero entra directo a `/pago`. Si lo dejás activado, la app igual
funciona: muestra "Revisá tu email para confirmar" y el barbero entra después de confirmar.

_(Opcional, recomendado: Authentication → Policies → activar **"Leaked password protection"**.)_

---

## 🔑 Cuenta de operador (studios.system)

Ya está creada la cuenta del operador para entrar a `/admin`:

- **Email:** `barberos.system@gmail.com`
- **Contraseña temporal:** `TurnerOS.Admin.2026`  ← cambiala cuando quieras (ver más abajo).

El operador es quien tiene ese email exacto (definido en la función `is_platform_admin()` de la
base y en `lib/platform.ts`). Cuando un barbero te manda el comprobante por WhatsApp, entrás a
`/admin`, buscás su barbería y tocás **"Activar · 30 días"**. Su turnero pasa de "Próximamente"
a online al instante.

Para cambiar la contraseña del operador, en el **SQL Editor** de Supabase:

```sql
update auth.users
set encrypted_password = extensions.crypt('TU_NUEVA_CONTRASEÑA', extensions.gen_salt('bf'))
where email = 'barberos.system@gmail.com';
```

---

## ✂️ Flujo del barbero

1. **Se registra** en `/signup` (nombre, barbería, su link, WhatsApp, email, contraseña).
2. Llega a **`/pago`**: envía el comprobante de $15.000 a **studios.system** por WhatsApp.
3. Mientras tanto, **configura todo en `/panel`**:
   - **Marca:** nombre, estudio, frase, bio, color de acento, contacto, ubicación (Google Maps),
     y sube **logo** (PNG con fondo transparente), **video de portada** y **galería** de trabajos.
   - **Servicios:** nombre, precio, duración, activar/pausar.
   - **Horarios:** por día — apertura/cierre (hasta 2 franjas, ej. mañana y tarde) e intervalo;
     abajo ve en vivo los turnos que verán sus clientes.
   - **Turnos:** agenda del día en tiempo real; marca atendido / no vino / cancela, bloquea
     horarios o cierra días.
4. Cuando confirmás el pago en `/admin`, su turnero **`turneros.net/su-nombre`** queda online.

---

## 🔒 Base de datos (Supabase)

Ya está creada y migrada (`supabase/migrations/`). Tablas: `tenants` (la barbería: marca,
medios, ubicación, horarios en `jsonb`, estado de pago), `services`, `appointments`,
`blocked_slots`, `gallery`, `reserved_slugs`.

- **Aislamiento total entre barberos** vía RLS: cada barbero solo ve/edita lo suyo
  (`current_tenant_id()` resuelve su tenant). El anónimo **nunca** toca las tablas directo.
- Todo lo público pasa por funciones `SECURITY DEFINER` que validan del lado del servidor y no
  exponen datos de otros: `get_public_tenant`, `get_availability`, `create_appointment`,
  `slug_available`.
- La generación de turnos (apertura/cierre + intervalo por día) está espejada entre SQL
  (`_day_slots`) y TS (`lib/slots.ts`).
- Un barbero **no puede autoactivarse**: un trigger impide cambiar `status`/`paid_until` salvo
  el operador.
- **Storage:** bucket `tenant-media` (público para lectura). Cada barbero solo escribe en su
  propia carpeta (`<tenant_id>/...`).

---

## 🔧 Variables de entorno (`.env.local`)

```env
NEXT_PUBLIC_SUPABASE_URL=https://udvsdqsjelhlqrahwrcg.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...   # publishable key (segura en el browser)
NEXT_PUBLIC_SITE_URL=https://turneros.net          # dominio final
```

Datos de la plataforma (alias `studios.system`, WhatsApp de pago/soporte, precio, email del
operador) están en **`lib/platform.ts`**.

---

## 🚀 Correr en local

```bash
npm install
npm run dev      # http://localhost:3000
```

## 🌐 Deploy (Vercel)

1. Subí el repo a GitHub y conectalo en [vercel.com](https://vercel.com).
2. Cargá las 3 variables de entorno de arriba (con `NEXT_PUBLIC_SITE_URL` = tu dominio real).
3. Apuntá tu dominio `turneros.net` a Vercel. Como el multitenant es por **ruta**
   (`turneros.net/slug`), no necesitás wildcard de subdominios.

---

## 🗂️ Estructura

```
app/
  page.tsx            → landing de turnerOS (marketing)
  signup/ login/ pago/→ alta, ingreso, pantalla de pago
  [slug]/             → turnero público del barbero + sus server actions
  panel/              → panel del barbero + server actions
  admin/              → consola del operador + server actions
  auth/actions.ts     → signup / login / logout
components/
  marketing/ auth/ public/ panel/ admin/   → una carpeta por superficie
  icons.tsx  Reveal.tsx                     → compartidos
lib/
  platform.ts   → constantes de turnerOS / studios.system
  types.ts      → tipos de dominio
  slots.ts      → generación de turnos (espejo del SQL)
  format.ts     → fechas, precios, WhatsApp, Maps
  data.ts       → acceso a datos server-side
  database.types.ts, supabase/  → tipos generados + clientes
supabase/migrations/  → esquema, RLS, RPCs, storage, trigger de signup
```

Hecho por **studiOS** · studios.system ✂️
