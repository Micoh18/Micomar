# Contexto de la hackathon (destilado)

Fuente: https://github.com/GonzaloCamps/metodo-hackathon-chiledao (revisado 2026-11-27). Solo lo que sirve a un equipo con experiencia; se descartó lo de NoahAI, el paso a paso de Solana Playground y la introducción a blockchain.

## Evento
- **Dev3pack Global Hackathon sobre Solana**, vie 27 – dom 29 nov 2026.
- **Cierre: domingo 29, 04:00 hora de Chile** (en la práctica, terminar el sábado en la noche).
- Sábado 28, 10:00–12:00: sesión online de feedback de proyectos.
- Equipos de 1 a 4. Se puede ganar solo (x402Warden, Protocol 01, StudyChain).
- Track local Chile = mismos criterios que "Best App Overall on Solana". Hub en el formulario: «Dev3pack Build Station (Santiago)».

## Requisitos duros
Obligatorio para enviar:
- Dirección de un **programa propio en Rust**, desplegado al menos en **devnet**.
- **Repositorio público** en GitHub (privado = eliminado). Sin claves ni keypair del programa.
- **Video < 3 min** mostrando el producto funcionando (track Pollar: máx 2 min).

Para el premio principal, además:
- **README** completo: problema, cómo instalar y probar, direcciones del programa, diagrama de la app.
- **Demo en vivo** (Vercel/Netlify). **Una landing sola es eliminatoria**: tiene que ser una app donde el usuario hace algo.

Reglas:
- IA y plantillas permitidas. Fork de otro equipo = descalificación.
- Se puede partir de código propio previo en Solana si se agregan funciones y el README declara qué existía y qué se hizo durante la hackathon.

## Cómo evalúan
- Jueces locales **+ una IA que lee el README y revisa a fondo la integración técnica** (verifica que el proyecto hace lo que dice). → El README es parte del producto.
- Dos etapas, dos rúbricas (producto y técnica). Primero filtran a top 100; esos tienen inspección de código, ajuste equipo-problema y verificación de la demo en vivo.
- Señales: cumplimiento de requisitos, claridad del producto, impacto real, calidad de la demo, despliegue, calidad del repo, **profundidad en el uso de Solana y sus SDK**.

### Autoevaluación (1–5, arreglar todo lo que quede ≤2 antes de construir)
| Criterio | 5 = |
| --- | --- |
| Claridad | Se entiende en una frase qué hace y para quién |
| Impacto real | Alguien lo tiene, le duele y hoy lo resuelve mal |
| Ajuste equipo-problema | Lo vivimos o tenemos red en ese mundo |
| Por qué Solana | Hace un trabajo que una app normal no puede (si sacas la cadena y la app queda igual, es decorativo) |
| Diferencia | No existe, o la diferencia cabe en una frase |
| Se puede probar | El jurado abre el link y usa el flujo principal sin ayuda ni fondos reales |
| Cabe en dos días | Un flujo principal, una acción principal en Solana |

Propuesta de valor: «Para [quién], que [problema], [nombre] [qué hace], a diferencia de [cómo lo resuelven hoy]».

## Formulario de entrega
- Pestaña Project del panel Dev3pack, 5 pasos (Project, Images, Links & video, Team, Review & submit). Editable hasta el cierre.
- Nombre ≤ 50 caracteres, frase corta ≤ 120, descripción ≤ 300 palabras, capturas, logo y banner.
- Por cada track de partner: explicar la integración **e indicar el archivo**.
- Abrir cada link en ventana privada antes de enviar. Postear etiquetando @dev3pack, @solana, @TryNoahAI.

## Gotchas técnicos que reportaron
- **Faucet de devnet se satura** durante la hackathon: pedir SOL ya (faucet.solana.com, con GitHub sube el límite). El deploy de un programa chico usó ~1,6 SOL.
- RPC público de devnet tira rate-limits en deploy; considerar RPC propio (Helius, etc.).
- IDL en formato antiguo de Anchor (Playground) → `@coral-xyz/anchor` fijo en `0.29.0`. Con Anchor CLI moderno no aplica, pero cuidar que IDL y cliente calcen.
- `u64` desde el cliente como `BN`.
- Si hay una instrucción tipo `initialize` que fija admin, llamarla antes de publicar la dirección.
- Phantom en testnet mode no muestra historial: la app debe linkear al explorer (devnet).
- "Se puede probar" pesa: minimizar la fricción del jurado con la wallet (instrucciones claras, airdrop/faucet integrado o flujo de demo).

## Panorama competitivo (mayo 2026: 382 proyectos, 30 finalistas)
- Saturado: **agentes de IA con pagos/seguridad** (9/30). Si se va por ahí, la diferencia tiene que caber en una frase.
- Otros clusters: contexto local LatAm (5), herencia/dead-man's-switch (4, ganó el 1°), privacidad/ZK (4), escrow/pagos (3).
- 1/3 de finalistas de LatAm. Chile: x402Warden (bono x402), EduMint, Vaquita, FundBridge, CertiLink.
- Requests for Startups de Solana **sin competidores en mayo**: futuros de vivienda, coleccionables exóticos, tokens de atención. (Mueven dinero real → versión muy acotada en devnet.)
- Lo común en ganadores: Solana hace algo que una DB no puede (transferir fondos sola, escrow condicional, reglas antes de pagar, registro inalterable).

## Referencias útiles
- Galería mayo 2026: https://app.dev3pack.xyz/hackathon/projects?season=may-2026
- Colosseum Copilot (comparar idea vs. 11k entregas): https://colosseum.com/copilot
- Requests for Startups: https://solana.com/es/request-for-startups (versión para agentes: https://solana.com/request-for-startups.md)
- FAQ Dev3pack: https://hack.dev3pack.xyz/faq · Mentor IA: https://solenegpt.bonfires.ai/
