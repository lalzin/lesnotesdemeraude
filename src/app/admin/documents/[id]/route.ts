import { exigerAdmin } from "@/lib/auth";
import { ouvrirFichier } from "@/lib/fichier";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await exigerAdmin();
  return ouvrirFichier((await params).id);
}
