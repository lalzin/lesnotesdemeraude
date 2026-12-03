import { STATUTS, type StatutInscription } from "@/lib/types";

const STYLE: Record<StatutInscription, string> = {
  en_attente: "pastille-attente",
  validee: "pastille-ok",
  liste_attente: "pastille-attente",
  refusee: "pastille-non",
  annulee: "pastille-neutre",
};

export default function Statut({ statut }: { statut: StatutInscription }) {
  return <span className={`pastille ${STYLE[statut]}`}>{STATUTS[statut]}</span>;
}
