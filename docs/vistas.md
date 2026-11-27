# Micomar: inventario de vistas (Android, Expo)

Figma: https://www.figma.com/design/GOINcy8ymCgSuh077oMAN4, página «Micomar · app (Android)» (marcos de 412×915). Navegación Material 3 con 3 destinos (Mapa, Mis hallazgos, Validar) y FAB «Registrar».

| Vista | Para qué | Programa / lógica |
|---|---|---|
| **Entrada** | | |
| A1 Bienvenida | «Empezar» (cuenta en el teléfono) o «Ya tengo una wallet» (Mobile Wallet Adapter) | Keypair local o MWA |
| A2 Permisos | Explica cámara y ubicación precisa antes del diálogo del sistema | expo-camera, expo-location |
| A3 Cuenta creada · respaldo | Solo con cuenta local: guardar la clave de respaldo | SecureStore |
| **Mapa** | | |
| B1 Mapa | Zonas de 0,1° con conteo de hallazgos verificados; filtro por especie | Lectura de cuentas `Finding` (getProgramAccounts) |
| B2 Zona expandida | Lista de hallazgos de la zona: especie y fecha, nunca el punto | idem, filtro por `cellId` |
| B3 Hallazgo público | Hallazgo de otra persona; botón «Pedir el punto exacto» | lectura `Finding` |
| B4 Pedir acceso | Motivo + institución; genera clave x25519 en el teléfono | `request_access(enc_pubkey, reason_uri)` |
| B5 Solicitud enviada | Estado pendiente + snackbar | lectura `AccessRequest` |
| **Registrar** | | |
| C1 Cámara | Foto con precisión de GPS visible | — |
| C2 Especie | Aviso del fondo, EXIF borrado, especie en filas de 56 dp | Redibujar imagen sin EXIF |
| C3 Generando prueba | Pasos: foto, zona, prueba, envío | snarkjs Groth16, Poseidon, `submit_finding` vía `/api/sponsor` |
| C4 Registrado | Qué quedó público y qué quedó en el teléfono, con leyenda | confirmación de tx + link al explorador |
| C5 Sin señal · en cola | Guardado local, se publica al volver la conexión | cola local + reintento |
| C6 No se pudo registrar | Error con salida; nada se pierde | reintento |
| **Mis hallazgos** | | |
| D1 Registros | Mis hallazgos con estado (verificado, 1 de 2, en cola, rechazado) | `Finding` por `finder` + cola local |
| D2 Colección | 12 especies del catálogo, 3 ganadas | cuentas `Badge` por dueño |
| D3 Solicitudes | Recibidas (como hallador) y enviadas (como investigador) | `AccessRequest` |
| D4 Tu hallazgo · solicitud | Decidir: «Compartir solo con ella» o «Rechazar» | `resolve_access(approve, eph_pubkey, nonce, ciphertext)` |
| D5 Punto compartido | Confirmación + evento nuevo en el registro | eventos `AccessResolved` |
| D6 Registro público | Línea de tiempo del hallazgo | eventos del programa |
| D7 Insignia | Detalle de una insignia ganada | `claim_badge` / `Badge` |
| D8 Punto recibido | Investigadora: punto descifrado y comprobado contra la huella | nacl.box open + Poseidon == commitment; intent `geo:` |
| **Validar y cuenta** | | |
| E1 Validar | Un hallazgo por pantalla; confirmar o rechazar | `validate_finding(approve)` |
| E2 Cola vacía | Estado vacío | — |
| E3 No eres validador | Explica la lista cerrada | `Validator` (set_validator por admin) |
| F1 Cuenta y ajustes | Cuenta, respaldos, tamaño de zona, notificaciones | — |
| F2 Qué protege y qué no | Garantías y límites declarados | — |

Datos de ejemplo en el Figma: conteos, N.º 42, cuentas, motivos, fechas y el catálogo de 12 especies (por definir). Fotos: espacios reservados para las fotos reales del autor.
