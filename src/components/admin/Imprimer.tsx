"use client";

export default function Imprimer({ texte = "Imprimer" }: { texte?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn btn-bleu print:hidden">
      {texte}
    </button>
  );
}
