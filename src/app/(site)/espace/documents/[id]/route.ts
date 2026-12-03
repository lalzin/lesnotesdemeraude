import { exigerFamille } from "@/lib/auth";
import { ouvrirFichier } from "@/lib/fichier";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { famille } = await exigerFamille();
  return ouvrirFichier((await params).id, famille.id);
}
