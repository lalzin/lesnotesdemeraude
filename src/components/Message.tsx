/** Message de retour d'un formulaire, lu dans l'adresse (?ok=… ou ?erreur=…). */
export default function Message({ ok, erreur }: { ok?: string; erreur?: string }) {
  if (erreur)
    return (
      <p role="alert" className="mb-6 rounded-xl border border-alerte/30 bg-[#fbdedb] px-4 py-3 text-[#8a1c15]">
        {erreur}
      </p>
    );
  if (ok)
    return (
      <p role="status" className="mb-6 rounded-xl border border-bleu-fonce/30 bg-[#d9f2e6] px-4 py-3 text-[#0c5c47]">
        {ok}
      </p>
    );
  return null;
}
