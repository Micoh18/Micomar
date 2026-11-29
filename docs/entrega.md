# Micomar: entrega

Guion del video y textos para el formulario de Dev3pack (pestaña Project). Cierre: domingo 29 de noviembre, 04:00 hora de Chile.

Todo lo que dice este documento sale del README y del código. No hay usuarios, métricas ni testimonios, y no hay que agregarlos al grabar ni al llenar el formulario.

## Links

| Campo | Valor |
|---|---|
| Demo en vivo (la app) | https://micomar.vercel.app |
| Sitio | https://micomar.xyz |
| Repositorio | https://github.com/Micoh18/Micomar |
| Programa (devnet) | `HkQ5qL5azW3qJxadqtmFq7Ub5TGvffchNUA2HrG6NvsA` |
| Explorador | https://explorer.solana.com/address/HkQ5qL5azW3qJxadqtmFq7Ub5TGvffchNUA2HrG6NvsA?cluster=devnet |
| Diseño (Figma) | https://www.figma.com/design/GOINcy8ymCgSuh077oMAN4 |
| Video | pendiente: pegar el link cuando esté subido |
| Contacto | contact@micomar.xyz |

En el campo de demo va la app, no el sitio. Las bases dicen que una landing sola es eliminatoria: `micomar.xyz` es la presentación y `micomar.vercel.app` es donde el jurado hace algo.

## Guion del video (2:45)

Límite de la hackathon: menos de 3 minutos, mostrando el producto funcionando. El guion tiene unas 340 palabras de locución, que a ritmo normal dan 2:35 a 2:45. Si al grabar pasa de 2:50, se corta la escena 6 antes que cualquier otra.

### Antes de grabar

- Dos ventanas del navegador con la app abierta: una normal (quien encuentra el hongo) y una privada (la investigadora). Son dos cuentas distintas.
- Ventana a tamaño de teléfono (unos 412 × 915) para que se vea como la app que es.
- Una foto de hongo propia a mano. Si no hay, se registra sin foto y se dice; no usar fotos de terceros.
- Una pestaña con el explorador de Solana en devnet y otra con el README en el diagrama.
- Hacer el recorrido completo una vez sin grabar, para tener un hallazgo ya verificado por si la red se pone lenta.

### Escenas

| N.º | Tiempo | En pantalla | Locución |
|---|---|---|---|
| 1 | 0:00–0:15 | `micomar.xyz`, la portada. Cursor quieto sobre el cuadrado de la zona. | «Si encuentras un hongo raro, hoy lo más sensato es no contarle a nadie dónde está. El punto exacto que le sirve a la ciencia también le sirve a quien quiere llevárselo todo. Por eso los datos que más importan son los que menos se comparten.» |
| 2 | 0:15–0:30 | En la portada, cambiar de «En el mapa público» a «En tu teléfono»: aparece el punto coral dentro del cuadrado. | «Micomar es un mapa de hongos que no marca el punto exacto. Publica una zona de unos once kilómetros y una prueba de conocimiento cero de que el hallazgo está dentro. El punto no sale de tu teléfono.» |
| 3 | 0:30–1:05 | La app. «Empezar», luego «Registrar»: foto, especie, la pantalla que genera la prueba y la de «Registrado», con lo público y lo privado. Abrir «Ver la transacción en el explorador». | «Entro sin wallet y sin SOL: la app crea una cuenta en el teléfono y paga las comisiones. Tomo la foto, elijo la especie y confirmo. Aquí el teléfono calcula la zona, una huella del punto y una prueba Groth16. El programa de Micomar verifica esa prueba en Solana, dentro de la misma transacción. Esto quedó público. Esto quedó solo aquí.» |
| 4 | 1:05–1:30 | Pestaña «Validar»: elegir «Validador de demostración 1», confirmar; repetir con el 2. Volver al mapa: la zona con su conteo. Abrir la insignia en «Mis hallazgos». | «Dos validadores de una lista cerrada confirman la especie mirando la foto. En esta demo esos dos validadores los opero yo, y la app lo muestra. Con dos votos el hallazgo aparece en el mapa, dentro de su zona, y gano la insignia de la especie, que no se puede transferir.» |
| 5 | 1:30–2:10 | Ventana privada: abrir el hallazgo, «Pedir el punto exacto», escribir el motivo, «Enviar la solicitud». Ventana normal: la solicitud, «Compartir solo con esta cuenta». Ventana privada: el punto recibido y comprobado. Cerrar en el registro público del hallazgo. | «Ahora soy una investigadora. Veo la zona, no el punto. Lo pido y explico para qué. De vuelta en la cuenta que encontró el hongo, llega la solicitud, y decido yo. Si acepto, el punto se cifra en mi teléfono solo para su clave. Ella lo descifra y comprueba que coincide con la huella publicada. La solicitud y la respuesta quedan en un registro público.» |
| 6 | 2:10–2:30 | El diagrama del README y la página del programa en el explorador. | «Sin la cadena esto no funciona: Solana verifica la prueba, exige las dos validaciones, ata la insignia a la cuenta y guarda el registro de accesos. En Android se firma con Mobile Wallet Adapter, y las fotos, sin metadatos, van a Supabase.» |
| 7 | 2:30–2:45 | La pantalla «Qué protege y qué no» de la app. Cierre en la portada de `micomar.xyz`. | «Es una entrega de hackathon: corre en devnet, no está auditada, y una prueba no detiene un GPS falsificado. Lo decimos dentro de la app. Micomar: el lugar exacto es de quien lo encontró.» |

### Al grabar

- Hablar de «prueba de conocimiento cero» una sola vez y de «Groth16» una sola vez. El resto, en palabras de quien recolecta.
- No decir cifras de uso ni «ya lo usan». El Hallazgo N.º 0 es de prueba y, si aparece, se dice.
- Si la prueba demora en generarse, no cortar: se ve que el trabajo ocurre en el teléfono. Si demora más de 10 segundos, acelerar ese tramo en edición.
- Subir el video como público o no listado y abrir el link en una ventana privada antes de pegarlo.

## Textos del formulario

### Nombre del proyecto (máximo 50 caracteres)

```
Micomar
```

### Frase corta (máximo 120 caracteres)

```
Un mapa de hongos que publica solo la zona, con una prueba ZK en Solana. El punto exacto no sale de tu teléfono.
```

Alternativa sin la sigla:

```
Un mapa de hongos que sirve para protegerlos: se publica la zona y el punto exacto no sale de tu teléfono.
```

### Descripción (máximo 300 palabras)

```
Quien encuentra un hongo raro o cotizado prefiere no reportarlo: el punto exacto que le sirve a la ciencia también le sirve a quien quiere llevárselo todo. Las plataformas actuales ocultan la ubicación al público, pero guardan el punto en su servidor y lo comparten según su propia política.

Micomar es un mapa de hongos que no tiene ese punto. Al registrar un hallazgo, el teléfono calcula una zona de 0,1° (unos 11 km), una huella Poseidon del punto y una prueba Groth16 de que el punto está dentro de la zona. Se publican la zona, la especie, el hash de la foto, la huella y la prueba. Nuestro programa en Solana la verifica en la cadena. El punto exacto se queda en el teléfono.

Dos validadores de una lista cerrada confirman la especie desde la foto, y quien encontró el hongo gana una insignia no transferible. Si un investigador quiere el punto, lo pide con un motivo. Quien lo encontró decide y, si acepta, el punto viaja cifrado solo para esa cuenta, que comprueba que coincide con la huella publicada. Cada solicitud y cada respuesta quedan en un registro público.

No hace falta SOL ni saber de cripto: la app paga las comisiones y la persona solo firma, en Android con Mobile Wallet Adapter. Las fotos van a Supabase Storage sin metadatos EXIF.

Por qué Solana: la cadena verifica la prueba, exige las dos validaciones, impide transferir la insignia y guarda el registro de accesos.

Límites declarados: corre en devnet, el programa no está auditado, la ceremonia del circuito es de desarrollo y los validadores de la demo los opera el equipo. Una prueba ZK no impide un GPS falsificado.

La idea parte de Mycoregen, del mismo autor, que ganó en Stellar Chile. El código es nuevo.
```

### Si el formulario pide los textos en inglés

Frase corta:

```
A fungi map that publishes only an 11 km zone with a ZK proof on Solana. The exact spot never leaves your phone.
```

Descripción:

```
People who find a rare or valuable mushroom tend not to report it: the exact spot that helps science also helps whoever wants to strip the site. Existing platforms hide the location in the public view, but they keep the exact point on their server and share it under their own policy.

Micomar is a fungi map that never holds that point. When you record a finding, the phone computes a 0.1° zone (about 11 km), a Poseidon commitment to the point, and a Groth16 proof that the point lies inside the zone. The zone, the species, the photo hash, the commitment and the proof are published. Our Solana program verifies the proof on-chain. The exact point stays on the phone.

Two validators from a closed list confirm the species from the photo, and the finder earns a non-transferable badge. A researcher who wants the point requests it with a reason. The finder decides and, if they accept, the point is encrypted only for that account, which checks it against the published commitment. Every request and every answer is kept in a public log.

No SOL and no crypto knowledge needed: the app pays the fees and the person only signs. On Android they sign with Mobile Wallet Adapter. Photos are stripped of EXIF metadata and stored in Supabase Storage.

Why Solana: the chain verifies the proof, enforces the two validations, makes the badge non-transferable and keeps the access log.

Stated limits: devnet only, unaudited program, a development-grade circuit ceremony, and demo validators run by the team. A ZK proof cannot stop a spoofed GPS.

The idea comes from Mycoregen, a project by the same author that won at Stellar Chile. The code in this submission is new.
```

### Tracks de partners

Por cada track el formulario pide explicar la integración e indicar el archivo.

**Solana Mobile**

```
App Android (Expo / React Native) con Mobile Wallet Adapter. Si la persona tiene una wallet instalada, la app pide autorización y la wallet firma cada transacción; la comisión la sigue pagando la app, así que la wallet solo agrega la firma de la persona. El token de autorización se guarda para no volver a pedirla en cada firma.

Archivo: app/src/lib/wallet.native.ts
```

**Supabase**

```
Supabase Storage guarda las fotos de los hallazgos. La app redibuja la foto en el teléfono (eso descarta los metadatos EXIF, incluido el GPS), calcula su SHA-256 y la sube al bucket público «fotos» con el hash como nombre. En la cadena queda solo el hash, así cualquiera puede comprobar que la foto no cambió.

Archivos: app/src/lib/photos.ts y supabase/migrations/20261128000000_fotos.sql
```

### Hub

```
Dev3pack Build Station (Santiago)
```

### Equipo

Una persona. Completar nombre, rol y redes en el formulario.

## Imágenes

El formulario pide capturas, logo y banner. Quedan por hacer:

- **Capturas** (de la app en `micomar.vercel.app`, a tamaño de teléfono): el mapa con una zona, la pantalla «Registrado» con lo público y lo privado, «Validar», la solicitud con «Compartir solo con esta cuenta» y el registro público de un hallazgo.
- **Logo:** `landing/favicon.svg` (el cuadrado de la zona recortado en la tierra). Exportarlo a PNG al tamaño que pida el formulario.
- **Banner:** una captura de la portada de `micomar.xyz` en escritorio.

## Publicación

Texto para el anuncio, etiquetando a las tres cuentas que piden las bases:

```
Micomar: un mapa de hongos que sirve para protegerlos y no para saquearlos.

Se publica solo una zona de unos 11 km, con una prueba de conocimiento cero verificada en Solana. El punto exacto no sale de tu teléfono.

Demo: https://micomar.vercel.app
Código: https://github.com/Micoh18/Micomar

@dev3pack @solana @TryNoahAI
```

## Lista antes de enviar

- [ ] El repositorio es público y no tiene claves ni el keypair del programa.
- [ ] El README tiene problema, instalación, dirección del programa y diagrama.
- [ ] `micomar.vercel.app` abre en una ventana privada y se puede registrar un hallazgo sin ayuda.
- [ ] `micomar.xyz` abre y el botón «Abrir la app» lleva a la demo.
- [ ] El video dura menos de 3 minutos y el link abre en una ventana privada.
- [ ] Nombre, frase corta, descripción, tracks, hub y equipo están completos.
- [ ] Capturas, logo y banner subidos.
- [ ] Anuncio publicado con las tres etiquetas.
