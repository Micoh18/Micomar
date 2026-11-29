import type { Finding } from "@/lib/program";
import { Tag } from "./kit";

/** Estado de un hallazgo: forma + icono + texto, nunca solo color. */
export function StatusTag({ finding: f }: { finding: Finding }) {
  if (f.status === "verified") return <Tag kind="ink" icon="check" label="Verificado 2 de 2" />;
  if (f.status === "rejected") return <Tag kind="outline" icon="close" label="Especie rechazada" />;
  return <Tag kind="sun" icon="hourglass-empty" label={`En revisión · ${f.approvals} de 2`} />;
}
