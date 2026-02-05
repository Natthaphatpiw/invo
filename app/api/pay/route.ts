import { NextResponse } from "next/server";
import { getDemoOrgId, getSupabaseServerClient } from "@/lib/supabaseServer";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const invoiceId = body.invoiceId as string | undefined;

    if (!invoiceId) {
      return NextResponse.json(
        { error: "Missing invoiceId" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    const orgId = getDemoOrgId();

    const { data: invoice } = await supabase
      .from("invoices")
      .select("id, total_amount")
      .eq("id", invoiceId)
      .maybeSingle();

    if (!invoice) {
      return NextResponse.json(
        { error: "Invoice not found" },
        { status: 404 }
      );
    }

    const paymentPayload = {
      org_id: orgId,
      invoice_id: invoice.id,
      amount: body.amount ?? invoice.total_amount,
      method: "qr",
      status: "submitted",
      payer_email: body.payerEmail || null,
      slip_filename: body.slipName || null,
      email_subject: body.emailSubject || null,
      email_body: body.emailBody || null,
      paid_at: new Date().toISOString()
    };

    const { error: paymentError } = await supabase
      .from("payments")
      .insert(paymentPayload);

    if (paymentError) {
      throw new Error(paymentError.message);
    }

    const { error: invoiceError } = await supabase
      .from("invoices")
      .update({ status: "paid" })
      .eq("id", invoiceId);

    if (invoiceError) {
      throw new Error(invoiceError.message);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
