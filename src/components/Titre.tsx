/** Bandeau de titre des pages intérieures. */
export default function Titre({ titre, chapo }: { titre: string; chapo?: string }) {
  return (
    <div className="bg-bleu text-white">
      <div className="conteneur py-14 md:py-20">
        <h1 className="max-w-3xl text-4xl md:text-6xl">{titre}</h1>
        {chapo && <p className="mt-5 max-w-2xl text-lg text-white/95">{chapo}</p>}
      </div>
    </div>
  );
}
