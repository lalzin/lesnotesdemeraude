const TZ = "Europe/Paris";

/** Date du jour à Paris, au format AAAA-MM-JJ. */
export function aujourdhui(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

export function ajouterJours(date: string, jours: number): string {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

export function ecartJours(de: string, a: string): number {
  return Math.round(
    (new Date(a + "T12:00:00Z").getTime() - new Date(de + "T12:00:00Z").getTime()) / 86400000
  );
}

export function dateLongue(date: string | null | undefined): string {
  if (!date) return "";
  const d = new Date(date.length === 10 ? date + "T12:00:00Z" : date);
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: TZ,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function dateCourte(date: string | null | undefined): string {
  if (!date) return "";
  const d = new Date(date.length === 10 ? date + "T12:00:00Z" : date);
  return new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, dateStyle: "short" }).format(d);
}
