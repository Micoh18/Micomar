import type { Finding } from "@/lib/program";
import { useT } from "@/ui/i18n";
import { Tag } from "./kit";

/** Estado de un hallazgo: forma + icono + texto, nunca solo color. */
export function StatusTag({ finding: f }: { finding: Finding }) {
  const t = useT();
  if (f.status === "verified") return <Tag kind="ink" icon="check" label={t("Verificado 2 de 2")} />;
  if (f.status === "rejected") return <Tag kind="outline" icon="close" label={t("Especie rechazada")} />;
  return <Tag kind="sun" icon="hourglass-empty" label={t("En revisión · {n} de 2", { n: f.approvals })} />;
}
