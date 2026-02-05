import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const taxInvoiceId = body.taxInvoiceId as string | undefined;
    const invoiceId = body.invoiceId as string | undefined;

    if (!taxInvoiceId || !invoiceId) {
      return NextResponse.json(
        { error: "Missing taxInvoiceId or invoiceId" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();

    const { error: taxError } = await supabase
      .from("tax_invoices")
      .update({ matched_invoice_id: invoiceId })
      .eq("id", taxInvoiceId);

    if (taxError) throw new Error(taxError.message);

    const { error: invoiceError } = await supabase
      .from("invoices")
      .update({ status: "tax_invoice_received" })
      .eq("id", invoiceId);

    if (invoiceError) throw new Error(invoiceError.message);

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
