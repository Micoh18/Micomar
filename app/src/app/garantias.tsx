// F2 Qué protege y qué no
import { View } from "react-native";
import { Icon, Screen, T, TopBar, type IconName } from "@/ui/kit";

const Item = ({ icon, title, body }: { icon: IconName; title: string; body: string }) => (
  <View style={{ flexDirection: "row", gap: 16, marginTop: 20 }}>
    <Icon name={icon} />
    <View style={{ flex: 1 }}>
      <T v="label">{title}</T>
      <T v="bodyS" style={{ marginTop: 2 }}>
        {body}
      </T>
    </View>
  </View>
);

export default function Garantias() {
  return (
    <Screen>
      <TopBar back title="Qué protege y qué no" />
      <T v="display">Lo que Micomar protege</T>
      <Item icon="smartphone" title="El punto exacto no sale de tu teléfono" body="Se usa aquí para generar la prueba. No se envía a ningún servidor ni se guarda en la cadena; por eso nadie puede filtrarlo, tampoco Micomar." />
      <Item icon="crop-square" title="Se publica solo una zona de unos 11 km" body="Un cuadrado de 0,1° de lado, junto con una prueba matemática de que el hallazgo está dentro. La red la verifica sin conocer el punto." />
      <Item icon="how-to-reg" title="Tú decides quién recibe el punto" body="Cada solicitud llega con un motivo. Si aceptas, el punto se cifra en tu teléfono para esa cuenta y nadie más puede abrirlo." />
      <Item icon="receipt-long" title="Cada acceso deja huella" body="Quién pidió, por qué y qué respondiste queda en un registro público que no se puede borrar." />
      <Item icon="no-photography" title="La foto se publica sin datos de ubicación" body="La app redibuja la foto antes de subirla, así se pierden los metadatos, incluido el GPS." />

      <T v="display" style={{ marginTop: 40 }}>
        Lo que no puede evitar
      </T>
      <Item icon="gps-off" title="Una ubicación falsificada" body="La prueba demuestra que el punto que entregó el teléfono está en la zona; no que el teléfono dijera la verdad. Para eso está la revisión de los validadores." />
      <Item icon="visibility" title="Lo que se ve en la foto" body="Un cerro, un letrero o un sendero reconocible pueden delatar el lugar. Encuadra solo el hongo." />
      <Item icon="person-search" title="Tu actividad es pública" body="Tu cuenta, las zonas donde registras y las fechas las puede ver cualquiera. Quien te conozca y sepa tu cuenta sabrá por dónde andas." />
      <Item icon="share" title="Que alguien filtre un punto que le compartiste" body="Quien lo recibe lo conoce para siempre y podría mostrarlo. Queda registrado quién lo recibió, pero no se puede deshacer." />
      <Item icon="phonelink-erase" title="Perder el teléfono" body="Los puntos exactos existen solo aquí. Si pierdes el dispositivo o borras los datos, se pierden; la clave de respaldo recupera la cuenta, no los puntos." />

      <T v="bodyS" soft style={{ marginTop: 32 }}>
        Versión de demostración en la red de pruebas de Solana. La configuración de la prueba se generó para desarrollo con una sola contribución, y los validadores son de demostración, operados por el equipo.
      </T>
    </Screen>
  );
}
