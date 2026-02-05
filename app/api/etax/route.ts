import { NextResponse } from "next/server";
import { getDemoOrgId, getSupabaseServerClient } from "@/lib/supabaseServer";

export const runtime = "nodejs";

export async function GET() {
  try {
    const supabase = getSupabaseServerClient();
    const orgId = getDemoOrgId();

    const { data: org } = await supabase
      .from("organizations")
      .select("name, tax_id")
      .eq("id", orgId)
      .maybeSingle();

    const { data: taxInvoice, error } = await supabase
      .from("tax_invoices")
      .select("tax_invoice_no, invoice_no, issue_date, total_amount, vat_amount, vat_rate, vendors(name, tax_id)")
      .eq("org_id", orgId)
      .order("issue_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw new Error(error.message);

    return NextResponse.json({
      org: org
        ? { name: org.name as string | null, taxId: org.tax_id as string | null }
        : null,
      taxInvoice: taxInvoice
        ? {
            taxInvoiceNo: taxInvoice.tax_invoice_no as string | null,
            invoiceNo: taxInvoice.invoice_no as string | null,
            issueDate: taxInvoice.issue_date as string | null,
            totalAmount: taxInvoice.total_amount as number | null,
            vatAmount: taxInvoice.vat_amount as number | null,
            vatRate: taxInvoice.vat_rate as number | null,
            vendorName: (taxInvoice as any).vendors?.name || null,
            vendorTaxId: (taxInvoice as any).vendors?.tax_id || null
          }
        : null
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
