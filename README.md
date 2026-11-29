# Micomar

![Micomar: un mapa de hongos que sirve para protegerlos y no para saquearlos](docs/img/banner.png)

**Un mapa de hongos que sirve para protegerlos y no para saquearlos.** Registras un hallazgo, se publica solo una zona de unos 11 km con una prueba de conocimiento cero de que el hallazgo está dentro, y el punto exacto no sale de tu teléfono.

Entrega para la Dev3pack Global Hackathon (Solana).

- **Demo en vivo:** https://app.micomar.xyz (web; funciona en el celular y en el computador)
- **App Android (APK):** [Micomar 0.1.0](https://github.com/Micoh18/Micomar/releases/tag/v0.1.0), probada en un Galaxy S22 con Phantom
- **Programa en devnet:** [`HkQ5qL5azW3qJxadqtmFq7Ub5TGvffchNUA2HrG6NvsA`](https://explorer.solana.com/address/HkQ5qL5azW3qJxadqtmFq7Ub5TGvffchNUA2HrG6NvsA?cluster=devnet)
- **Diseño (Figma):** https://www.figma.com/design/GOINcy8ymCgSuh077oMAN4
- **Tracks de partners:** Solana Mobile (app Android con Mobile Wallet Adapter) y Supabase (fotos).

## Cómo se ve

Diseño de la app en Figma (los datos de estas pantallas son de ejemplo):

| Bienvenida | Mapa por zonas | Hallazgo registrado |
|:---:|:---:|:---:|
| <img src="docs/img/a1-bienvenida.png" width="230" alt="Pantalla de bienvenida: registra el hongo, el lugar se queda contigo"> | <img src="docs/img/b1-mapa.png" width="230" alt="Mapa con zonas de 0,1 grados y conteo de hallazgos verificados"> | <img src="docs/img/c4-registrado.png" width="230" alt="Hallazgo registrado: qué quedó público y qué quedó en el teléfono"> |
| Solo se publica un cuadrado de unos 11 km | Zonas con hallazgos verificados, nunca un punto | El punto coral existe solo en tu teléfono |

| Validar | Solicitud de acceso | Colección |
|:---:|:---:|:---:|
| <img src="docs/img/e1-validar.png" width="230" alt="Pantalla de validación: un hallazgo por pantalla"> | <img src="docs/img/d4-solicitud.png" width="230" alt="Solicitud de acceso al punto exacto, con las opciones compartir o rechazar"> | <img src="docs/img/d2-coleccion.png" width="230" alt="Colección de insignias por especie"> |
| Dos validadores confirman la especie | Quien encontró el hongo decide | Una insignia por especie, no transferible |

El sistema visual es un «mapa guía de parque»: tierra verde, agua crema y tinta. El amarillo es para actuar y el coral solo para el punto privado. La zona publicada siempre es un cuadrado exacto; lo irregular es el terreno. Está descrito en [`DESIGN.md`](DESIGN.md) y el archivo completo está en [Figma](https://www.figma.com/design/GOINcy8ymCgSuh077oMAN4).

## El problema

Quien encuentra un hongo raro o cotizado prefiere no reportarlo: el punto exacto que le sirve a la ciencia también le sirve a quien quiere llevárselo todo. Las plataformas actuales «ocultan» la ubicación en la vista pública, pero guardan el punto exacto en su servidor y lo comparten según su propia política. Los datos que más importan son los que menos se comparten.

## Qué hace Micomar

1. **Registrar.** La app toma la foto y la ubicación. En el teléfono calcula la zona (una celda de 0,1°, unos 11 km), una huella del punto (`Poseidon(lat, lon, sal)`) y una prueba Groth16 de que el punto está dentro de la zona. Se publica zona, especie propuesta, hash de la foto, huella y prueba. El programa verifica la prueba en la cadena.
2. **Validar.** Dos validadores de una lista cerrada confirman la especie desde la foto. Con dos confirmaciones el hallazgo queda verificado y aparece en el mapa.
3. **Insignia.** Quien encontró el hongo gana la insignia de esa especie: una cuenta atada a su dirección, sin ninguna instrucción que permita transferirla.
4. **Acceso al punto.** Un investigador pide el punto con un motivo. Quien encontró el hongo decide. Si acepta, el punto se cifra en su teléfono (`nacl.box`) para la clave del investigador, que lo descifra y comprueba que coincide con la huella publicada. Cada solicitud y cada respuesta quedan en un registro público.
5. **Sin SOL.** La app paga renta y comisiones; la persona solo firma.

```mermaid
flowchart LR
  subgraph Teléfono
    A[Foto + GPS] --> B[Zona 0,1° + huella Poseidon]
    B --> C[Prueba Groth16<br/>snarkjs]
    P[(Punto exacto y sal<br/>solo aquí)]
  end
  C --> S[/api/sponsor<br/>paga la comisión/]
  S --> M[Programa Micomar<br/>Solana devnet]
  A -- foto sin EXIF --> F[(Supabase Storage)]
  M --> V[Validadores · quórum 2]
  V --> I[Insignia no transferible]
  R[Investigador] -- solicitud con motivo --> M
  P -- nacl.box, solo si el hallador acepta --> M
  M -- punto cifrado --> R
```

## Qué protege y qué no

Protege: el punto exacto no está en ningún servidor ni en la cadena; solo se publica la zona; cada acceso lo aprueba quien encontró el hongo y queda registrado.

No puede evitar: un GPS falsificado (la prueba demuestra que el punto entregado por el teléfono está en la zona, no que el teléfono dijera la verdad); que el fondo de la foto delate el lugar; que la dirección pública revele la actividad de su dueño; que quien recibe un punto lo filtre (queda registrado quién lo recibió); perder el teléfono (los puntos existen solo ahí).

## Estructura

| Carpeta | Qué hay |
|---|---|
| `circuits/` | Circuito Circom `InCell` (697 restricciones) y scripts de compilación y prueba |
| `zk/` | Artefactos del circuito y `SETUP.md` con la ceremonia y los hashes |
| `programs/micomar/` | Programa Anchor: `submit_finding`, `validate_finding`, `claim_badge`, `request_access`, `resolve_access` y administración de validadores. Pruebas con LiteSVM |
| `app/` | App Expo / React Native (Android y web) |
| `app/api/` | Funciones del servidor: `sponsor` (paga comisiones) y `demo-validar` |
| `tools/` | Generación de claves, administración en devnet, generador de la clave de verificación |
| `docs/` | Inventario de vistas y sistema de diseño |

Versiones: Anchor 1.0.2, Solana CLI 3.1.10, `groth16-solana` 0.3.1, Circom 2.2.3, snarkjs 0.7.6, Expo SDK 55.

## Probarlo

### La app (web)

```bash
cd app
npm install
cp .env.example .env.local   # completa las variables que tengas
npm run web
```

La app necesita `/api/sponsor` para pagar las comisiones. En desarrollo:

```bash
# desde la raíz; lee las claves de keys/ (sponsor.json, validator1.json, validator2.json)
node tools/admin/dev-api.mjs
```

### El programa

```bash
anchor build
cargo test -p micomar     # 5 pruebas con una prueba Groth16 real (zk/fixture.json)
```

### El circuito

```bash
cd circuits && npm install
node scripts/build.mjs    # compila y exporta a zk/
node scripts/prove.mjs    # genera y verifica una prueba de ejemplo
```

## Cuentas de demostración (declaradas)

Para que el jurado pueda recorrer el flujo completo sin depender de terceros, el equipo opera estas cuentas en devnet:

| Rol | Dirección |
|---|---|
| Administrador del programa | `6uuKUbrPkmhwnmSzxsct8PYpJpGEMvYLGQzAkS4imn5r` |
| Pagadora de comisiones | `3qDAW93r6Ky5neuUg2T59n5BLHmGy2RFPEEh6FJCAGPC` |
| Validador de demostración 1 | `5usMhRavKCKiZWC2H2e6igvcXv3SwdcoxQCdkGxdvUZ2` |
| Validador de demostración 2 | `9BAF29ndjLWQ3SKendR7hNAyfThgDfSeoB74ehx9JU9r` |

- **Modo demostración en «Validar».** Cualquier persona puede emitir el voto de los validadores de demostración desde la app (`/api/demo-validar`). Existe solo para esta entrega: en una versión real los validadores son personas con experiencia en micología y ese modo no existe.
- **Hallazgo N.º 0.** Lo registró el equipo para probar el flujo de punta a punta. Su ubicación es de ejemplo (zona 38,6°S 71,6°O, sector Conguillío) y no tiene foto. No es una observación real.
- **Hallazgo N.º 1.** También es una prueba del equipo, hecha sobre la demo publicada: misma ubicación de ejemplo, y su «foto» es la ilustración de la morchella, no una fotografía.
- **Ilustraciones.** Los dibujos de las especies son propios (`assets/hongos/`, generados con `tools/gen_hongos.py`). No hay fotos de terceros.

## Límites de esta entrega

- **Ceremonia de desarrollo.** La fase 2 del circuito tiene una sola contribución (ver `zk/SETUP.md`). No es apta para producción: quien hizo esa contribución podría fabricar pruebas falsas si no descartó la entropía.
- **Solo devnet.** El programa no está auditado.
- **Límite de envíos por IP** en `/api/sponsor`: vive en memoria de cada instancia; frena abusos simples, no un ataque.
- **Motivo de la solicitud** limitado a 96 bytes, guardado directamente en la cadena.
- **Prueba en Android.** El motor de JavaScript de React Native no ejecuta WebAssembly, así que la prueba se genera en un WebView oculto que carga una página estática de la web. El punto no sale del teléfono, pero esa página se descarga: generar la prueba sin conexión queda pendiente.
- **Catálogo de 12 especies**, fuera de la cadena.
