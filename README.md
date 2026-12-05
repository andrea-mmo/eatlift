# Eatlift

Diario de entreno y nutrición en español. Es una app web instalable (PWA) que funciona sin conexión.

**Todo se queda en tu dispositivo:** sin cuentas, sin analítica y sin enviar datos a ningún servidor.
La app solo descarga sus propios archivos desde donde está publicada.

Los valores nutricionales del menú son **estimaciones**. Esto no es consejo médico ni nutricional.

## Instalar en el iPhone

1. Abre en **Safari** la dirección de la app: `https://andrea-mmo.github.io/eatlift/`
2. Toca **Compartir** (el cuadrado con la flecha; en algunas versiones está dentro de **···**).
3. Elige **Añadir a pantalla de inicio**. Si aparece la opción **Abrir como app web**, déjala activada.
4. Toca **Añadir** y abre la app desde el icono de la pantalla de inicio.
5. Ábrela una vez con conexión. A partir de ahí funciona sin ella.

> **Importante:** la app instalada y la página abierta en Safari guardan los datos **por separado**.
> Instálala primero y usa siempre el icono. Si ya habías anotado algo en Safari, haz allí una copia
> y restáurala dentro de la app instalada.

## Traer tus datos del prototipo (plan-forma.html)

1. En el prototipo: **Ajustes → Ver y copiar texto**.
2. En Eatlift (la app instalada): **Ajustes → Restaurar**, pega el texto y toca **Leer texto**.
3. Revisa el resumen y toca **Sí, restaurar**.

Se importan comidas marcadas, extras, peso, cintura, pasos, series, escalada, lista de la compra,
fotos y objetivos. El menú y las rutinas no cambian. La semana de entreno solo se importa si la
habías cambiado en el prototipo.

## Copia de seguridad

Tus datos viven solo en el móvil. Se pierden si borras la app, si borras los datos de Safari o si
cambias de teléfono sin copia. La app te avisa cuando pasan más de 14 días sin hacer una.

### Hacer una copia

1. **Ajustes** (la rueda de arriba a la derecha) → **Copia de seguridad**.
2. Elige:
   - **Copia con fotos (ZIP):** todo, incluidas las fotos. Es la recomendada.
   - **Solo datos (JSON):** más pequeña, sin fotos.
3. Toca **Guardar eatlift-…** y, en la hoja de compartir, **Guardar en Archivos** (mejor en iCloud Drive).

La copia no va cifrada: contiene tus medidas y fotos. Guárdala donde solo tú puedas verla.

### Restaurar

1. **Ajustes → Restaurar → Elegir archivo** y selecciona el ZIP o el JSON.
2. Revisa el resumen y confirma.

Restaurar una copia de Eatlift **sustituye** todos los datos actuales, menú y rutinas incluidos.
Con una copia sin fotos, las fotos que haya en el móvil se conservan.

## Qué hace

- **Hoy:** kcal y macros frente a tu objetivo, comidas del día, cambios, extras, peso y peso objetivo, medidas (cuello, cintura alta y baja), pasos y calorías activas.
- **Entreno:** series con peso y repeticiones, última vez, sugerencia de progresión, temporizador de descanso y escalada.
- **Progreso:** media de 7 días, ritmo semanal, gráficas de peso, cintura, cuello y por ejercicio, marcas y fotos.
- **Compra:** lista de la semana por categorías, con casillas y botón de copiar.
- **Ajustes:** objetivos, semana de entreno, tema, editores de menú y rutinas, copia de seguridad y borrado.

El temporizador de descanso avisa con un sonido si la app está abierta. Con el iPhone bloqueado
sigue contando, pero no puede avisarte.

## Desarrollo

Necesita Node 22.12 o superior.

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

Para probar la versión de producción (con service worker) en `http://localhost:4173/eatlift/`:

```bash
npm run preview:pages
```

Otros comandos: `npm run build`, `npm run typecheck` y `node scripts/make-icons.mjs` (regenera los iconos).

Se usa **React** porque las pantallas comparten estado y los editores de menú y rutinas son mucho más
fáciles de mantener con componentes que con JS puro.

### Estructura

```
src/
  data/     valores iniciales: alimentos, comidas, semana, rutinas y ajustes
  domain/   lógica pura y sus tests (totales, compra, ritmo, progresión, copias)
  db/       IndexedDB con Dexie: esquema, carga inicial y acceso a datos
  ui/       componentes, pantallas y estilos
public/     iconos
```

- Los datos de `src/data/` solo se cargan **la primera vez**. Después, el menú y las rutinas se editan
  desde la app y cambiar esos archivos no afecta a quien ya la tiene instalada.
- Si cambias el esquema de la base de datos, añade una versión nueva en `src/db/schema.ts` con su
  migración. No modifiques la existente.
- `src/data/seed.test.ts` compara los datos iniciales con el prototipo si existe
  `prototipo/plan-forma.html`. Ese archivo no se publica.

## Publicar en GitHub Pages

`.github/workflows/deploy.yml` ejecuta los tests, compila y publica cada vez que se sube algo a `main`.
En GitHub, **Settings → Pages → Source** tiene que estar en **GitHub Actions**.

En la app instalada, cuando haya una versión nueva aparecerá **Actualizar**.

## Mejoras futuras

- Sincronización entre dispositivos (hoy, la copia de seguridad es la forma de pasar datos).
