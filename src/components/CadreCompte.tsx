export default function CadreCompte({ titre, chapo, children }: { titre: string; chapo?: string; children: React.ReactNode }) {
  return (
    <div className="conteneur max-w-xl py-14 md:py-20">
      <h1 className="text-4xl md:text-5xl">{titre}</h1>
      {chapo && <p className="mt-4 text-galet">{chapo}</p>}
      <div className="carte mt-8">{children}</div>
    </div>
  );
}
