# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Stack

Expo / React Native (confirmado 2026-11-27). Android primero; iOS después. Expo exporta además una versión web para el link de demo en vivo que pide el jurado. Programa on-chain en Rust/Anchor en Solana devnet; pruebas Groth16 (Circom + snarkjs) generadas en el dispositivo.

## Users

**Principal: recolector en terreno.** Aficionado o recolector de hongos en los bosques de la Araucanía (Chile), con el celular en la mano, a veces con mala señal, que acaba de encontrar un hongo y quiere registrarlo sin revelar el lugar. En general no usa criptomonedas.

Secundarios: **validadores** (personas con experiencia en micología que confirman la especie desde una foto) e **investigadores** (consultan el mapa por zonas y piden el punto exacto de un hallazgo, explicando para qué).

## Product Purpose

Micomar es un mapa de hongos que sirve para protegerlos y no se puede usar para saquearlos. Hoy, quien encuentra una especie rara o cotizada prefiere no reportarla porque el punto exacto también le sirve a quien quiere llevárselo todo; los datos que más importan son los que menos se comparten. Éxito: que alguien registre un hallazgo valioso sabiendo que el lugar exacto no sale de su teléfono, y que la ciencia igual reciba la zona, la especie verificada y un canal de acceso controlado por quien encontró el hongo.

## Positioning

El punto exacto nunca se guarda en un servidor. Se publica solo una zona de unos 11 km (celda de 0,1°) junto con una prueba de conocimiento cero de que el hallazgo está dentro de ella, verificada en Solana. Las plataformas existentes (por ejemplo, la ubicación «oculta» de iNaturalist) ocultan la ubicación en la vista pública pero guardan el punto exacto y lo comparten según su propia política; Micomar no tiene ese punto. Cada acceso al punto exacto lo aprueba quien encontró el hongo y queda en un registro público que no se puede borrar.

## Operating Context

- Registro en terreno: foto con la cámara, GPS del dispositivo y especie propuesta. La app borra los metadatos EXIF y advierte que el fondo de la foto puede delatar el lugar.
- La prueba se genera en el teléfono; la transacción la paga la app (fee payer patrocinado). La persona no necesita SOL.
- Validación por quórum: dos validadores confirman la especie; al quedar verificado, el hallador gana la insignia de esa especie.
- Acceso: el investigador pide el punto con un motivo; el hallador acepta o rechaza; si acepta, el punto viaja cifrado solo para ese investigador, que comprueba que coincide con la huella publicada.
- Evaluación de la hackathon: el jurado prueba la demo sin ayuda desde un link; para eso habrá validadores y un hallador de demostración operados por el equipo, declarados en el README.

## Capabilities and Constraints

- Hackathon Dev3pack sobre Solana; cierre domingo 29 nov 2026 a las 04:00 hora de Chile. Una sola persona construye.
- Solana devnet, programa propio en Anchor. Avalanche solo si sobra tiempo.
- Wallet: Android con Mobile Wallet Adapter cuando hay wallet instalada; cuenta temporal en el dispositivo para quien no tiene.
- Interfaz en español de Chile.
- Sin red social: no hay seguidores, publicaciones ni comentarios.
- Insignias no transferibles: no se venden ni se regalan.
- Límites declarados: no se puede impedir un GPS falsificado; la dirección pública del hallador revela su actividad; el investigador que recibe un punto podría filtrarlo (queda registrado quién lo recibió).
- Tracks de partners elegidos (2026-11-27): **Solana Mobile** (app Android con Mobile Wallet Adapter) y **Supabase** (almacenamiento de fotos y del respaldo cifrado). No se postula a Pollar, Firecrawl, ElevenLabs ni Byte.
- Repositorio: https://github.com/Micoh18/Micomar. Dominio previsto para la demo web: micomar.xyz.
- Por decidir: catálogo de especies (el MVP usa un catálogo corto fuera de la cadena).

## Brand Commitments

Nombre: **Micomar** (confirmado el 2026-11-27; reemplaza al provisorio «Micelio»). Sin identidad visual previa que respetar. Mientras no haya fotos reales se usan ilustraciones de trazo propias (`assets/hongos/*.svg`, generadas con `tools/gen_hongos.py`), marcadas como ejemplo.

## Evidence on Hand

- Fotos reales de hongos del autor: pendientes de subir. No usar fotos de terceros ni inventar hallazgos; mientras tanto, espacios para foto marcados como tales.
- El autor ganó Stellar Chile en DoraHacks con Mycoregen (proyecto de micología); el README debe declarar que la idea parte de ese proyecto y que el código de esta entrega es nuevo.
- No hay usuarios, testimonios ni métricas: no fabricarlos.

## Product Principles

1. El lugar exacto pertenece a quien encontró el hongo. Nada en el producto puede depender de que un servidor lo tenga.
2. Lo público y lo privado se distinguen siempre, de un vistazo y sin jerga.
3. Registrar en terreno tiene que tomar segundos y funcionar con una mano y con mala señal.
4. Sin jerga cripto: la persona toma la foto y confirma; la cadena trabaja por detrás.
5. Cada acceso deja huella, y la app lo muestra.

## Accessibility & Inclusion

Uso al aire libre: luz solar directa, manos ocupadas o con guantes, señal intermitente. Objetivos táctiles de al menos 48 dp, contraste de texto WCAG AA, y que nada dependa solo del color (verde/rojo).
