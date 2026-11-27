# Micomar: sistema de diseño

> **Obsoleto.** Este documento describe la v1 descartada (modo oscuro). El sistema vigente está en `DESIGN.md`.

Figma: https://www.figma.com/design/GOINcy8ymCgSuh077oMAN4 (páginas «Pantallas» y «Componentes»). Los tokens viven como variables de Figma en la colección `Micomar`, modo `Noche`.

## Idea visual

Suelo de bosque de noche. **Musgo = público**, **ámbar = privado**: todo lo que toca el punto exacto es ámbar, todo lo que está en Solana es musgo. El elemento memorable es la **celda rayada** (la zona de unos 11 km): es el único gesto gráfico fuerte; el resto se mantiene sobrio.

## Tokens

```css
:root {
  --bg-base: #17130E;        /* fondo */
  --bg-surface: #211B15;     /* tarjetas, hojas */
  --bg-raised: #2C241C;      /* controles secundarios */
  --line: #3A3026;
  --text-primary: #F2EADB;   /* 15,5:1 sobre base */
  --text-secondary: #BDB2A0; /* 8,8:1 */
  --text-muted: #958A78;     /* 5,4:1 en base, 5,0:1 en surface; no usar sobre raised */
  --text-on-accent: #17130E;
  --public: #9CC27A;         /* musgo: datos en Solana, acción principal */
  --public-dim: #2F3A22;
  --private: #EE9A52;        /* ámbar: punto exacto, acciones que lo comparten */
  --private-dim: #45301C;
  --danger: #EF7E6A;
  --danger-dim: #45231D;
  --radius-control: 14px;
  --radius-pill: 999px;
}
```

Espaciado: 4, 8, 12, 16, 20, 24. Contraste medido con la fórmula WCAG: todo texto normal ≥ 4,5:1.

## Tipografía

| Estilo | Fuente | Uso |
|---|---|---|
| Display XL / L | Fraunces SemiBold 32/36, 24/28 | Títulos de pantalla, nombre de especie |
| Title | DM Sans SemiBold 17/22 | Encabezados, cifras destacadas |
| Body / Body S | DM Sans Regular 15/22, 13/18 | Texto |
| Label | DM Sans SemiBold 13/18, sin mayúsculas | Etiquetas de sección |
| Button | DM Sans SemiBold 15/20 | Botones |
| Mono / Mono M | IBM Plex Mono 12/16, 13/18 | **Solo datos reales**: hashes, direcciones, coordenadas |
| Nombre científico | Fraunces Italic | Siempre en cursiva |

## Reglas aplicadas (de las skills instaladas)

**frontend-design** (Anthropic)
- Nada de etiquetas en MAYÚSCULAS ni metadatos unidos con «·». Se usan comas o frases.
- El monoespaciado no es decoración: solo para hashes, direcciones y coordenadas.
- Sin brillos ni blur decorativos; la red de micelio de la bienvenida es el único ornamento y sale del tema.
- Textos desde la persona usuaria: «Compartir punto», no «resolve_access». El mismo verbo de punta a punta («Registrar hallazgo» → «Hallazgo registrado»).

**ui-ux-pro-max** (comunitaria, auditada)
- Objetivos táctiles ≥ 44 px (chips de 46, botón volver de 44, botones de 52) y ≥ 8 px entre ellos.
- Barra inferior con 5 destinos como máximo; texto de pestaña ≥ 12 px.
- El mapa no depende solo del color: cada celda lleva trama y número.
- Toda contribución tiene progreso y recompensa visibles (validación 1 de 2, colección 3 de 12).
- Respetar las áreas seguras (`env(safe-area-inset-*)`) en la barra inferior y en los CTA fijos.

**web-design-guidelines** (Vercel). Checklist para implementar:
- Botones con solo ícono (volver, filtros, otra foto, registrar +) con `aria-label`.
- `focus-visible` en todo lo interactivo, nunca `outline: none` sin reemplazo.
- `<button>` para acciones y `<a>`/`<Link>` para navegar.
- Estados de carga terminan en «…»: «Generando prueba…», «Registrando…». El botón queda habilitado hasta que parte la solicitud y después muestra el spinner con `aria-busy`.
- Resultados asíncronos (transacción confirmada, error) en una región `aria-live="polite"`.
- `prefers-reduced-motion`: sin animaciones de entrada; animar solo `transform` y `opacity`.
- Comillas tipográficas “ ” y `…` en vez de `...`.
- Números con `font-variant-numeric: tabular-nums` en conteos y fechas.
- Hashes y direcciones con `translate="no"`.
- Mapa: puntos agrupados con conteo; nada de miles de marcadores DOM.

## Pendiente de diseño
- Estado «Generando prueba…» en Registrar (botón con progreso).
- Foto real del hongo en vez de la ilustración provisoria.
