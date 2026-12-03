"use client";

import { useRef, useState } from "react";

const MAX = 4 * 1024 * 1024;

/** Réduit une photo trop lourde (téléphone) avant l'envoi ; laisse les PDF tels quels. */
async function alleger(f: File): Promise<File> {
  if (!f.type.startsWith("image/") || f.size < 1.5 * 1024 * 1024) return f;
  try {
    const image = await createImageBitmap(f);
    const k = Math.min(1, 2200 / Math.max(image.width, image.height));
    const toile = document.createElement("canvas");
    toile.width = Math.round(image.width * k);
    toile.height = Math.round(image.height * k);
    toile.getContext("2d")!.drawImage(image, 0, 0, toile.width, toile.height);
    const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, "image/jpeg", 0.82));
    if (!blob || blob.size >= f.size) return f;
    return new File([blob], f.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return f; // format que le navigateur ne sait pas lire : envoyé tel quel
  }
}

export default function DepotDocument({
  action,
  types,
  defaut,
}: {
  action: (f: FormData) => void | Promise<void>;
  types: { id: string; titre: string; aide: string }[];
  defaut?: string;
}) {
  const [type, setType] = useState(defaut ?? types[0].id);
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const champ = useRef<HTMLInputElement>(null);

  async function envoyer(formData: FormData) {
    const brut = champ.current?.files?.[0];
    if (!brut) return setMessage("Choisissez un fichier à envoyer.");
    setEnvoi(true);
    const fichier = await alleger(brut);
    if (fichier.size > MAX) {
      setEnvoi(false);
      return setMessage("Ce fichier dépasse 4 Mo. Envoyez un PDF plus léger ou une photo moins grande.");
    }
    formData.set("fichier", fichier);
    await action(formData);
  }

  return (
    <form action={envoyer} className="carte space-y-5">
      <h2 className="text-3xl">Déposer un document</h2>
      <div>
        <label htmlFor="type" className="etiquette">De quel document s&apos;agit-il ?</label>
        <select id="type" name="type" value={type} onChange={(e) => setType(e.target.value)} className="champ">
          {types.map((t) => <option key={t.id} value={t.id}>{t.titre}</option>)}
        </select>
        <p className="aide">{types.find((t) => t.id === type)?.aide}</p>
      </div>
      <div>
        <label htmlFor="fichier" className="etiquette">Le fichier</label>
        <input ref={champ} id="fichier" name="fichier" type="file" required accept="application/pdf,image/jpeg,image/png,image/webp,image/heic" onChange={() => setMessage("")} className="champ file:mr-4 file:rounded-full file:border-0 file:bg-bleu-fonce file:px-4 file:py-2 file:font-semibold file:text-white" />
        <p className="aide">Un PDF ou une photo nette prise avec votre téléphone. 4 Mo au plus ; les photos trop lourdes sont allégées automatiquement.</p>
      </div>
      <div>
        <label htmlFor="commentaire" className="etiquette">Un mot pour le bureau (facultatif)</label>
        <input id="commentaire" name="commentaire" maxLength={300} className="champ" />
      </div>
      {message && <p role="alert" className="rounded-xl bg-[#fbdedb] px-4 py-3 text-[#8a1c15]">{message}</p>}
      <button disabled={envoi} className="btn btn-bleu">{envoi ? "Envoi en cours…" : "Envoyer le document"}</button>
    </form>
  );
}
