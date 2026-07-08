# Turnero · Simón Bongiovanni — Mónaco Barber Studio

Turnero online + panel de gestión para Simón Bongiovanni (barbero en Córdoba, atiende en **Mónaco Barber Studio**, Rondeau 30).

- **Público** (`/`): landing con la reserva en 3 pasos (servicio → día en calendario → horario → datos), galería de trabajos y ubicación. Al confirmar, el cliente le manda el detalle a Simón por **WhatsApp**.
- **Panel** (`/panel`): Simón ve sus turnos por día, los marca como atendidos / no vino / cancelados, bloquea horarios o días enteros, edita precios y ve todo **en vivo** (realtime).

Stack: **Next.js 15** (App Router) · **React 19** · **Tailwind CSS v4** · **Supabase** (Postgres + Auth + Realtime).

---

## 🚀 Cómo correr en local

```bash
npm install
npm run dev
```

Abrí http://localhost:3000 (si el 3000 está ocupado: `npx next dev -p 3100`).

Las credenciales de Supabase ya están en `.env.local`. **No hace falta configurar nada más para que funcione.**

---

## ✅ Lo que tenés que personalizar (importante)

### 1) WhatsApp de Simón — ✅ ya configurado
Está cargado el número de Simón en **`.env.local`**:

```env
NEXT_PUBLIC_WHATSAPP_NUMBER=5493546435886   # +54 9 3546 43-5886
```

Si algún día cambia, editá esa línea (formato internacional, sin `+` ni espacios) y reiniciá el server. Al deployar, cargá la misma variable en Vercel.

### 2) Contraseña del panel
El panel entra con la contraseña **`Monaco351!`**. Para cambiarla, corré esto en el SQL Editor de Supabase:

```sql
update auth.users
set encrypted_password = extensions.crypt('TU_NUEVA_CONTRASEÑA', extensions.gen_salt('bf'))
where email = 'simon@monacobarber.studio';
```

(El email `simon@monacobarber.studio` es interno para el login; no necesita ser real.)

### 3) Precios y servicios
Se editan **desde el panel → pestaña "Servicios"** (precio, activar/pausar). Ya están cargados:
Corte $18.000 · Corte + Barba $22.000 · Barba $6.000.

### 4) Días y horarios de atención
En **`lib/config.ts`**:
- `SLOTS` — los horarios (`08:00, 09:00, 13:00, 14:00, 15:00, 21:00, 22:00`).
  ⚠️ Si cambiás los horarios, actualizá también el array `v_allowed` dentro de la función `create_appointment` en Supabase.
- `OPEN_WEEKDAYS` — días abiertos (por defecto Lun–Sáb; domingo cerrado).
- `BOOKING_WINDOW_DAYS` — cuántos días para adelante se puede reservar (21).

Además, desde el panel Simón puede **bloquear** slots o **cerrar días** puntuales.

### 5) Verificar la ubicación en el mapa
El mapa apunta a `"Mónaco 3 Barber Studio, Córdoba"` (`BUSINESS.mapsQuery` en `lib/config.ts`). Si el pin no queda perfecto, ajustá ese texto por el nombre exacto tal cual figura en Google Maps.

---

## 🌐 Deploy (Vercel, recomendado)

1. Subí el repo a GitHub y conectalo en [vercel.com](https://vercel.com).
2. Cargá las variables de entorno (mismas que `.env.local`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_WHATSAPP_NUMBER`
   - `NEXT_PUBLIC_SITE_URL` (la URL final, ej. `https://simonbongiovanni.vercel.app`)
3. Deploy. Listo.

---

## 🗂️ Estructura

```
app/
  page.tsx            → landing pública (hero + reserva + galería + ubicación)
  actions.ts          → server actions públicos (disponibilidad + crear turno)
  panel/              → panel del barbero (login + dashboard) + sus actions
  layout.tsx          → fuentes, metadata, PWA
  globals.css         → sistema de diseño (paleta, tipografía, animaciones)
components/            → Hero, BookingFlow (calendario+flujo), Gallery, InfoSection, panel/*
lib/
  config.ts           → negocio: horarios, días, WhatsApp, medios
  supabase/           → clientes (browser / server / middleware)
  format.ts           → fechas, precios, links de WhatsApp/Maps
public/               → logo Mónaco, firma de Simón, videos y fotos, íconos
```

## 🔒 Base de datos (Supabase)

Ya está creada y configurada. Tablas: `services`, `appointments`, `blocked_slots`.

- Las reservas públicas pasan por funciones `SECURITY DEFINER` (`create_appointment`, `get_availability`) que validan todo del lado del servidor (horario válido, sin doble reserva, no en el pasado) y **nunca exponen datos de otros clientes**.
- Un índice único parcial impide dos turnos activos en el mismo día/hora.
- RLS restringe la gestión de turnos solo al usuario de Simón.

> Nota de seguridad opcional: en Supabase → Authentication → Policies, podés activar **"Leaked password protection"** para reforzar la contraseña del panel.

---

Hecho con foco en que sacar un turno sea lo más rápido y simple posible. ✂️
