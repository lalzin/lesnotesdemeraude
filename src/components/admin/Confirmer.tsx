"use client";

/** Bouton d'envoi qui demande confirmation avant une action difficile à défaire. */
export default function Confirmer({
  question,
  children,
  className,
  name,
  value,
}: {
  question: string;
  children: React.ReactNode;
  className?: string;
  name?: string;
  value?: string;
}) {
  return (
    <button
      name={name}
      value={value}
      className={className}
      onClick={(e) => {
        if (!window.confirm(question)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
