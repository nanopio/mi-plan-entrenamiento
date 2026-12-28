# Mi Plan Personalizado — App de Entrenamiento y Alimentación (PWA)

Aplicación web móvil (PWA) 100% personalizada para entrenamiento, alimentación y seguimiento de progreso. Cada usuario que abre el mismo enlace configura su propio plan de forma privada en su dispositivo (`localStorage` + `IndexedDB`), sin cuentas ni bases de datos compartidas.

## Características principales

- **Evaluación inicial guiada (6 pasos)**: datos físicos, actividad diaria, múltiples objetivos combinables, condiciones de salud y lesiones, medidas opcionales, fotos privadas en el dispositivo, días de entreno (1–7), duración (15/30/45/60 min), comidas y presupuesto individual.
- **Calendario flexible (Lunes a Domingo)**: seguimiento contra tu meta semanal (`X / 5`, `X / 7`, etc.), marcado dinámico de **☕ Día de descanso** o **⚠️ Falta**, y acceso rápido a una **🏠 Rutina Express en Casa (15 min)** sin equipo manteniendo siempre activos tu dieta y control de agua.
- **Entreno guiado para principiantes**: vista de lista o uno por uno, cronómetro de sesión y descanso, guías paso a paso con enlace a video, Plan B ("Máquina ocupada") y Semáforo de Dolor.
- **Alimentación y Lista de Compras Individual**: menú diario adaptado con porciones visuales (regla de la mano), registro de agua/sueño y lista de compras de 4 semanas con control de presupuesto.
- **Progreso y Estadísticas**: gráficas interactivas (peso, cintura, molestia, energía), comparativa visual privada (`Antes / Hoy / Mi Meta`), historial de sesiones y exportación para WhatsApp / `.md` / `.json`.

## Publicar en Netlify (3 pasos)

Este repositorio ya incluye [`netlify.toml`](./netlify.toml) (`publish = "public"`) y `public/_redirects`:

1. Entra a [app.netlify.com](https://app.netlify.com) e inicia sesión con GitHub.
2. Haz clic en **Add new site → Import an existing project → GitHub** (o en un sitio existente ve a **Site configuration → Build & deploy → Link repository**).
3. Selecciona `mi-plan-entrenamiento` y pulsa **Deploy site**. Netlify publicará la carpeta `public` automáticamente.
