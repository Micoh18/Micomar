# Micelio: especificación de arquitectura

*Nombre provisorio. Versión para las hackathons de Solana (Dev3pack) y Avalanche (Team1 Chile), noviembre de 2026.*

## 1. Alcance

### 1.1 Entregas

| | Solana | Avalanche |
|---|---|---|
| Red | devnet | Fuji C-Chain (chainId 43113) |
| Contrato | Programa en Rust con Anchor | Contrato en Solidity |
| Cierre | Domingo 29, 04:00 hora de Chile | Domingo 29, hora por confirmar |
| Requisito mínimo | Programa desplegado, repo público con README, demo publicada, video de menos de 3 minutos | Contrato desplegado, una transacción verificable en Snowtrace, demo en URL, repo público, video de pitch |

### 1.2 Qué entra en el MVP

1. Registrar un hallazgo con zona pública, compromiso de la ubicación exacta y prueba ZK de que el punto está dentro de la zona.
2. Validación por quórum de dos validadores.
3. Insignia no transferible por especie verificada.
4. Solicitud, aprobación y entrega cifrada de la ubicación exacta, con registro público.
5. Mapa por celdas con conteo de hallazgos.
6. En Solana, comisiones pagadas por la app.

### 1.3 Qué queda fuera del MVP

Recompensas por especie, compresión de estado, Blinks, identificación con IA, garantías de validadores y catálogo completo de especies. Ver sección 12.

### 1.4 Plan B

Si la verificación de la prueba dentro del contrato no funciona en una red a la hora de corte (sección 13), en esa red el contrato guarda el compromiso y la celda sin verificar la prueba, y la prueba se verifica en el navegador. El resto del flujo no cambia. Hay que declararlo en el README.

## 2. Actores

| Actor | Qué hace | Requisitos |
|---|---|---|
| Hallador | Registra hallazgos, aprueba o rechaza solicitudes de acceso | Wallet |
| Validador | Confirma o rechaza la especie de un hallazgo | Wallet incluida en la lista de validadores |
| Investigador | Solicita la ubicación exacta de un hallazgo | Wallet y un par de claves de cifrado generado en el navegador |
| Administrador | Agrega y quita validadores | Wallet del equipo |

## 3. Componentes

```
┌──────────────────────────────────────────────────────────────┐
│  App web móvil (Next.js en Vercel)                           │
│  ├─ Captura: cámara + GPS                                    │
│  ├─ Prover ZK en el navegador (snarkjs, WASM)                │
│  ├─ Cifrado de la entrega (tweetnacl box)                    │
│  ├─ Mapa por celdas (MapLibre o Leaflet)                     │
│  └─ ChainAdapter ── SolanaAdapter / AvalancheAdapter         │
└───────┬──────────────────────┬──────────────────┬────────────┘
        │                      │                  │
        ▼                      ▼                  ▼
┌───────────────┐   ┌────────────────────┐  ┌──────────────────┐
│ Programa      │   │ Contrato Solidity  │  │ Almacenamiento   │
│ Anchor        │   │ + Verifier.sol     │  │ de fotos         │
│ (devnet)      │   │ (Fuji)             │  │ (fuera de cadena)│
└───────▲───────┘   └────────────────────┘  └──────────────────┘
        │
┌───────┴───────────────────────┐
│ Ruta /api/sponsor (Vercel)    │
│ firma como fee payer          │
└───────────────────────────────┘
```

No hay backend propio ni base de datos. La app lee el estado directamente de cada cadena.

## 4. Codificación de la ubicación

### 4.1 Coordenadas

Las coordenadas se convierten a enteros sin signo, en microgrados:

```
latE6 = round((lat + 90)  * 1_000_000)     rango [0, 180_000_000]
lonE6 = round((lon + 180) * 1_000_000)     rango [0, 360_000_000]
```

Ambos valores caben en 29 bits.

### 4.2 Celdas

Una celda mide 0,1° por lado, es decir 100.000 microgrados, unos 11 km en latitud.

```
CELL        = 100_000
cellLatMin  = floor(latE6 / CELL) * CELL
cellLonMin  = floor(lonE6 / CELL) * CELL
cellId      = (cellLatMin / CELL) * 3600 + (cellLonMin / CELL)
```

`cellId` cabe en un `u32`. El tamaño de celda es un parámetro: para especies amenazadas se puede usar 1° (CELL = 1_000_000).

### 4.3 Compromiso

```
salt        = 31 bytes aleatorios (menor que el módulo del campo BN254)
commitment  = Poseidon(latE6, lonE6, salt)
```

La sal es obligatoria. Sin ella, dentro de una celda hay solo 10^10 puntos posibles y el compromiso se rompe por fuerza bruta.

## 5. Circuito ZK

### 5.1 Herramientas

Circom con circomlib, pruebas Groth16 sobre la curva BN254, generadas en el navegador con snarkjs.

La razón de esta elección es usar una sola cadena de herramientas para las dos redes: snarkjs exporta un verificador en Solidity para Avalanche, y la misma prueba se verifica en Solana con el crate `groth16-solana`, que usa las operaciones nativas de la curva. La prueba se genera en el teléfono, así que la ubicación nunca pasa por un servidor.

Alternativa: Noir. En Solana requiere compilar un verificador con Sunspot, que no está auditado y es sensible a las versiones.

### 5.2 Entradas

| Señal | Tipo | Descripción |
|---|---|---|
| `lat` | privada | latE6 |
| `lon` | privada | lonE6 |
| `salt` | privada | sal del compromiso |
| `commitment` | pública | Poseidon(lat, lon, salt) |
| `cellLatMin` | pública | borde inferior de la celda en latitud |
| `cellLonMin` | pública | borde inferior de la celda en longitud |

### 5.3 Restricciones

```circom
pragma circom 2.1.6;
include "circomlib/circuits/poseidon.circom";
include "circomlib/circuits/bitify.circom";
include "circomlib/circuits/comparators.circom";

template InCell(CELL) {
    signal input lat;
    signal input lon;
    signal input salt;
    signal input commitment;
    signal input cellLatMin;
    signal input cellLonMin;

    component h = Poseidon(3);
    h.inputs[0] <== lat;
    h.inputs[1] <== lon;
    h.inputs[2] <== salt;
    commitment === h.out;

    // 0 <= lat - cellLatMin < CELL
    signal dLat <== lat - cellLatMin;
    component bLat = Num2Bits(20);
    bLat.in <== dLat;
    component ltLat = LessThan(20);
    ltLat.in[0] <== dLat;
    ltLat.in[1] <== CELL;
    ltLat.out === 1;

    // 0 <= lon - cellLonMin < CELL
    signal dLon <== lon - cellLonMin;
    component bLon = Num2Bits(20);
    bLon.in <== dLon;
    component ltLon = LessThan(20);
    ltLon.in[0] <== dLon;
    ltLon.in[1] <== CELL;
    ltLon.out === 1;
}

component main {public [commitment, cellLatMin, cellLonMin]} = InCell(100000);
```

`Num2Bits(20)` obliga a que la diferencia sea un número no negativo de 20 bits, lo que impide que un valor negativo pase la comparación. Con 20 bits el circuito sirve también para CELL = 1_000_000.

### 5.4 Qué valida el contrato además de la prueba

- `cellLatMin % CELL == 0` y `cellLatMin < 180_000_000`.
- `cellLonMin % CELL == 0` y `cellLonMin < 360_000_000`.
- Calcula `cellId` a partir de los bordes, no lo recibe del usuario.

### 5.5 Ceremonia

Para la hackathon: archivo público de Powers of Tau y una fase 2 hecha por el equipo. Es una configuración de desarrollo y hay que decirlo en el README.

### 5.6 Qué prueba y qué no

Prueba que el punto comprometido está dentro de la celda publicada. No prueba que la persona estuvo físicamente ahí: un GPS falsificado produce una prueba válida.

## 6. Entrega cifrada de la ubicación

1. El investigador genera en el navegador un par de claves x25519 y envía la clave pública en su solicitud.
2. Si el hallador aprueba, la app cifra `(latE6, lonE6, salt)` con `nacl.box` usando una clave efímera, y publica en la cadena: clave pública efímera (32 bytes), nonce (24 bytes) y texto cifrado (unos 55 bytes).
3. El investigador descifra y recalcula `Poseidon(latE6, lonE6, salt)`. Si coincide con el compromiso del hallazgo, sabe que recibió el punto verdadero.

La comprobación del paso 3 es lo que hace innecesario confiar en el hallador.

### 6.1 Custodia del secreto

`(latE6, lonE6, salt)` se guarda en el almacenamiento local del navegador. Como respaldo, se cifra con una clave derivada de la firma de un mensaje fijo con la wallet y se sube junto a la foto. Si el usuario cambia de teléfono, firma el mismo mensaje y lo recupera.

## 7. Fotos

- La foto se sube a un almacenamiento fuera de la cadena (IPFS con un servicio de pinning, o un bucket). En la cadena se guardan el hash SHA-256 y la URI.
- **Antes de subir, la app elimina los metadatos EXIF.** Las fotos de celular incluyen las coordenadas GPS, y dejarlas anula toda la protección. Se hace redibujando la imagen en un canvas y exportándola.
- La app avisa que el fondo de la foto puede revelar el lugar.

## 8. Modelo de datos

Los mismos conceptos en las dos redes.

### 8.1 Hallazgo

| Campo | Tipo | Notas |
|---|---|---|
| id | u64 | correlativo |
| finder | dirección | |
| speciesId | u32 | especie propuesta, de un catálogo fuera de la cadena |
| cellId | u32 | calculado por el contrato |
| commitment | 32 bytes | |
| photoHash | 32 bytes | SHA-256 |
| photoUri | texto, máx. 96 | |
| createdAt | i64 | |
| status | enum | Pending, Verified, Rejected |
| approvals | u8 | |
| rejections | u8 | |

### 8.2 Validador

`address`, `active`.

### 8.3 Validación

`findingId`, `validator`, `approve` (bool). Una por par hallazgo y validador.

### 8.4 Insignia

`owner`, `speciesId`, `findingId`, `earnedAt`. Una por par dueño y especie.

### 8.5 Solicitud de acceso

| Campo | Tipo | Notas |
|---|---|---|
| findingId | u64 | |
| researcher | dirección | |
| encPubkey | 32 bytes | clave x25519 del investigador |
| reasonUri | texto, máx. 96 | motivo de la solicitud |
| status | enum | Pending, Approved, Denied |
| ephPubkey | 32 bytes | se llena al aprobar |
| nonce | 24 bytes | se llena al aprobar |
| ciphertext | bytes, máx. 80 | se llena al aprobar |
| requestedAt, resolvedAt | i64 | |

### 8.6 Reglas

- Quórum: 2 aprobaciones pasan el hallazgo a Verified; 2 rechazos, a Rejected.
- Un validador no puede validar su propio hallazgo ni votar dos veces.
- La insignia se emite al pasar a Verified, solo si el hallador no tiene ya la de esa especie.
- Solo se puede pedir acceso a hallazgos Verified.
- Solo el hallador resuelve las solicitudes de su hallazgo.

## 9. Programa de Solana (Anchor)

### 9.1 Cuentas

| Cuenta | Seeds |
|---|---|
| Config | `["config"]` |
| Validator | `["validator", validator_pubkey]` |
| Finding | `["finding", id.to_le_bytes()]` |
| Validation | `["validation", finding_pubkey, validator_pubkey]` |
| Badge | `["badge", owner_pubkey, species_id.to_le_bytes()]` |
| AccessRequest | `["access", finding_pubkey, researcher_pubkey]` |

`Config` guarda el administrador y el contador de hallazgos. Que `Validation`, `Badge` y `AccessRequest` sean PDAs hace que los duplicados fallen solos al crear la cuenta.

### 9.2 Instrucciones

| Instrucción | Firmante | Qué hace |
|---|---|---|
| `initialize` | admin | Crea Config |
| `set_validator(pubkey, active)` | admin | Alta o baja de validador |
| `submit_finding(species_id, cell_lat_min, cell_lon_min, commitment, proof, photo_hash, photo_uri)` | hallador | Valida bordes, verifica la prueba, crea Finding |
| `validate_finding(approve)` | validador | Crea Validation, actualiza contadores y estado |
| `claim_badge` | cualquiera | Crea Badge si el hallazgo está Verified |
| `request_access(enc_pubkey, reason_uri)` | investigador | Crea AccessRequest |
| `resolve_access(approve, eph_pubkey, nonce, ciphertext)` | hallador | Aprueba con la entrega cifrada, o rechaza |

`claim_badge` va separada de `validate_finding` para no cargar la creación de la insignia a la transacción del validador.

### 9.3 Verificación de la prueba

- Crate `groth16-solana`, con la clave de verificación convertida a constantes de Rust.
- Entradas públicas: `commitment`, `cell_lat_min` y `cell_lon_min`, cada una como 32 bytes big-endian.
- La transacción debe pedir más unidades de cómputo con `ComputeBudgetProgram.setComputeUnitLimit`.
- Punto delicado conocido: el formato de la prueba que entrega snarkjs no es el que espera el crate. Hay que convertir el orden de bytes y negar el punto A. Conviene resolver esto primero, con una prueba fija en un test.

### 9.4 Insignias

MVP: la cuenta `Badge` es la insignia. No se puede transferir porque no existe ninguna instrucción que lo haga.

Extra: emitir además un token de Token Extensions con la extensión no transferible, para que aparezca en las wallets.

### 9.5 Comisiones pagadas por la app

1. La app arma la transacción con `feePayer` igual a la cuenta del equipo.
2. El usuario la firma parcialmente con su wallet.
3. La app la envía a `/api/sponsor`, que revisa que solo llame al programa de Micelio, firma como fee payer y la transmite.

La ruta debe rechazar cualquier transacción que incluya instrucciones de otros programas, salvo Compute Budget. Si no, cualquiera puede gastar los fondos del equipo.

Pendiente: la renta de las cuentas nuevas la paga quien figure como `payer` en la instrucción. Para que el usuario no necesite SOL, el `payer` de las cuentas debe ser también la cuenta del equipo.

### 9.6 Eventos

`FindingSubmitted`, `FindingValidated`, `FindingStatusChanged`, `BadgeEarned`, `AccessRequested`, `AccessResolved`.

## 10. Contrato de Avalanche (Solidity)

### 10.1 Estructura

```solidity
contract Micelio {
    IVerifier public verifier;          // Verifier.sol generado por snarkjs
    address public admin;
    uint64  public findingCount;

    mapping(address => bool) public isValidator;
    mapping(uint64 => Finding) public findings;
    mapping(uint64 => mapping(address => bool)) public hasValidated;
    mapping(address => mapping(uint32 => Badge)) public badges;
    mapping(uint64 => mapping(address => AccessRequest)) public requests;
    mapping(uint32 => uint32) public verifiedCountByCell;
}
```

### 10.2 Funciones

| Función | Quién | Notas |
|---|---|---|
| `setValidator(address, bool)` | admin | |
| `submitFinding(speciesId, cellLatMin, cellLonMin, commitment, a, b, c, photoHash, photoUri)` | hallador | Llama a `verifier.verifyProof(a, b, c, [commitment, cellLatMin, cellLonMin])` |
| `validateFinding(id, approve)` | validador | Al llegar al quórum cambia el estado y emite la insignia |
| `requestAccess(id, encPubkey, reasonUri)` | investigador | |
| `resolveAccess(id, researcher, approve, ephPubkey, nonce, ciphertext)` | hallador | |

En Solidity la insignia se emite dentro de `validateFinding`, porque no hay cuentas que crear.

### 10.3 Notas

- El orden de las entradas públicas debe ser el mismo que en el circuito.
- `verifiedCountByCell` permite leer el mapa sin recorrer eventos.
- Insignias: MVP con el `mapping`. Extra: ERC-721 con las transferencias bloqueadas.
- Despliegue con Foundry o Hardhat, y verificación del código en Snowtrace.
- En el MVP no hay comisiones patrocinadas en Avalanche: el usuario usa AVAX del faucet.
- La transacción que cumple el requisito de la hackathon es cualquier `submitFinding` exitoso.

## 11. App

### 11.1 Pantallas

| Pantalla | Contenido |
|---|---|
| Mapa | Celdas con conteo de hallazgos verificados, filtro por especie |
| Registrar | Cámara, lectura de GPS, selector de especie, generación de la prueba, envío |
| Hallazgo | Foto, especie, celda, estado, validaciones, botón para pedir acceso |
| Validar | Cola de hallazgos pendientes, solo para validadores |
| Colección | Insignias ganadas y especies por descubrir |
| Accesos | Solicitudes recibidas y enviadas, con el registro público de cada hallazgo |

### 11.2 Abstracción de cadena

```ts
interface ChainAdapter {
  connect(): Promise<string>;
  submitFinding(input: FindingInput, proof: Groth16Proof): Promise<string>;
  validateFinding(id: bigint, approve: boolean): Promise<string>;
  claimBadge(id: bigint): Promise<string>;
  requestAccess(id: bigint, encPubkey: Uint8Array, reasonUri: string): Promise<string>;
  resolveAccess(id: bigint, researcher: string, delivery: Delivery | null): Promise<string>;
  listFindings(filter?: FindingFilter): Promise<Finding[]>;
  listBadges(owner: string): Promise<Badge[]>;
  listAccessRequests(id: bigint): Promise<AccessRequest[]>;
}
```

La interfaz, el circuito, el cifrado y todas las pantallas son comunes. Solo cambian los dos adaptadores.

### 11.3 Flujo de registro

1. Tomar la foto y eliminar EXIF.
2. Leer el GPS y calcular `latE6`, `lonE6`, los bordes de la celda, la sal y el compromiso.
3. Guardar el secreto en local y subir el respaldo cifrado junto con la foto.
4. Generar la prueba con snarkjs.
5. Enviar `submitFinding` por el adaptador activo.

### 11.4 Lectura de datos

- Solana: `getProgramAccounts` con filtros por tipo de cuenta, o los métodos `.all()` de Anchor.
- Avalanche: lecturas de los `mapping` y `getLogs` sobre los eventos.
- No hay indexador. Con el volumen de una demo no hace falta.

### 11.5 Mapa

MapLibre o Leaflet con teselas de OpenStreetMap. Cada celda con hallazgos se dibuja como un rectángulo calculado desde `cellId`.

### 11.6 Requisitos del navegador

- HTTPS, que Vercel entrega por defecto. Sin HTTPS no hay cámara ni GPS.
- Los permisos de cámara y ubicación deben pedirse desde un toque del usuario.
- Probar en un iPhone y en un Android reales el primer día.

## 12. Extras, en orden de prioridad

1. Token no transferible de Token Extensions para las insignias.
2. Compresión de estado con Light Protocol para los hallazgos. Refuerza el argumento de por qué Solana.
3. Blinks para pedir y aprobar accesos desde un enlace.
4. Recompensas por especie y zona.
5. Sugerencia de especie con IA a partir de la foto.
6. Celdas más grandes para especies amenazadas.

## 13. Plan y horas de corte

Reparto sugerido para tres personas: una en circuito y Solana, una en Avalanche, una en la app y la demo.

| Cuándo | Qué | Corte |
|---|---|---|
| Viernes 27 | Circuito compilado y prueba generada en el navegador. Contratos con todo menos la verificación. App con registro y mapa contra datos falsos | Si al cierre del día no hay una prueba válida en el navegador, se pasa al plan B en ambas redes |
| Sábado 28, mañana | Verificación en Fuji con Verifier.sol. Verificación en devnet con groth16-solana. Sesión de feedback de 10:00 a 12:00 | |
| Sábado 28, 14:00 | | Si la verificación en Solana no funciona, plan B solo en Solana |
| Sábado 28, tarde | Flujo completo en devnet, comisiones patrocinadas, acceso cifrado | |
| Sábado 28, 20:00 | Grabar el video de Solana | A esta hora se congelan las features de Solana |
| Domingo 29, antes de las 04:00 | Entregar Solana | |
| Domingo 29 | Cerrar el flujo en Fuji, verificar en Snowtrace, video de pitch, entregar Avalanche | |

## 14. Seguridad y límites conocidos

| Riesgo | Estado |
|---|---|
| GPS falsificado | Sin solución. Lo mitigan los validadores. Hay que declararlo |
| EXIF con coordenadas | Resuelto: se elimina antes de subir |
| El fondo de la foto revela el lugar | Solo aviso al usuario |
| La dirección del hallador es pública, y sus hallazgos revelan por dónde se mueve | Sin solución en el MVP |
| Celda con pocos hallazgos | El tamaño de celda es configurable |
| Validadores coludidos | Lista cerrada en el MVP. Garantías como extra |
| Pérdida del secreto | Respaldo cifrado con clave derivada de la wallet |
| El investigador que recibe el punto lo publica | Sin solución técnica. El registro público muestra quién tuvo acceso |
| Abuso de la ruta de comisiones | Lista blanca de programas y límite por dirección |
| Ceremonia de desarrollo | Declarada en el README. No apta para producción |

## 15. Entregables

### Solana

- [ ] Programa desplegado en devnet, con su ID en el README
- [ ] Repositorio público
- [ ] README con: qué es, cómo correrlo, qué existía antes y qué se hizo durante la hackathon
- [ ] Demo publicada en Vercel
- [ ] Video de menos de 3 minutos con el producto funcionando

En el README hay que mencionar que la idea parte de un proyecto anterior en Stellar y que todo el código de esta entrega es nuevo, si ese es el caso.

### Avalanche

- [ ] Contrato desplegado y verificado en Fuji
- [ ] Enlace a una transacción en Snowtrace
- [ ] Demo en una URL
- [ ] Repositorio público
- [ ] Video de pitch

## 16. Por verificar antes de construir

Esta especificación se escribió sin probar el código. Antes de comprometerse con cada pieza:

1. Versión actual de `groth16-solana` y formato exacto que espera para la prueba y la clave de verificación. El MCP de desarrollo de Solana sirve para esto.
2. Unidades de cómputo que consume la verificación en devnet.
3. Que el verificador de Solidity que exporta snarkjs compile con la versión de Solidity del proyecto.
4. Tiempo de generación de la prueba en un celular de gama media.
5. Si NoahAI puede generar la base del programa y de la app. Las partes de ZK y cifrado hay que escribirlas a mano.
6. Hora exacta de cierre de Avalanche.
