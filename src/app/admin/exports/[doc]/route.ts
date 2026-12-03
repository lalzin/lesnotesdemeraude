import { exigerAdmin } from "@/lib/auth";
import { aujourdhui } from "@/lib/dates";
import { DOCUMENTS, construire, versCsv, type DocId } from "@/lib/exports";

export async function GET(_: Request, { params }: { params: Promise<{ doc: string }> }) {
  await exigerAdmin();
  const { doc } = await params;
  if (!(doc in DOCUMENTS)) return new Response("Document inconnu", { status: 404 });
  const csv = versCsv(await construire(doc as DocId));
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="notes-emeraude-${doc}-${aujourdhui()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
