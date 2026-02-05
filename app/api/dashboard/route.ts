import { NextResponse } from "next/server";
import { getDemoOrgId, getSupabaseServerClient } from "@/lib/supabaseServer";

export const runtime = "nodejs";

const parseDate = (value: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return value;
};

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const start = parseDate(url.searchParams.get("start"));
    const end = parseDate(url.searchParams.get("end"));

    const supabase = getSupabaseServerClient();
    const orgId = getDemoOrgId();

    let invoiceQuery = supabase
      .from("invoices")
      .select("id, invoice_no, total_amount, wht_amount, status, issue_date, due_date, vendors(name)")
      .eq("org_id", orgId);

    if (start) invoiceQuery = invoiceQuery.gte("issue_date", start);
    if (end) invoiceQuery = invoiceQuery.lte("issue_date", end);

    let taxQuery = supabase
      .from("tax_invoices")
      .select("id, vat_amount, issue_date")
      .eq("org_id", orgId);

    if (start) taxQuery = taxQuery.gte("issue_date", start);
    if (end) taxQuery = taxQuery.lte("issue_date", end);

    let receiptQuery = supabase
      .from("receipts")
      .select("id, vat_amount, issue_date, total_amount, customer_name")
      .eq("org_id", orgId);

    if (start) receiptQuery = receiptQuery.gte("issue_date", start);
    if (end) receiptQuery = receiptQuery.lte("issue_date", end);

    let paymentQuery = supabase
      .from("payments")
      .select("id, amount, paid_at, status, invoices(invoice_no, vendors(name))")
      .eq("org_id", orgId);

    if (start) paymentQuery = paymentQuery.gte("paid_at", start);
    if (end) paymentQuery = paymentQuery.lte("paid_at", end);

    const [invoiceResult, taxResult, receiptResult, paymentResult] =
      await Promise.all([invoiceQuery, taxQuery, receiptQuery, paymentQuery]);

    if (invoiceResult.error) throw new Error(invoiceResult.error.message);
    if (taxResult.error) throw new Error(taxResult.error.message);
    if (receiptResult.error) throw new Error(receiptResult.error.message);
    if (paymentResult.error) throw new Error(paymentResult.error.message);

    const invoices = invoiceResult.data || [];
    const taxInvoices = taxResult.data || [];
    const receipts = receiptResult.data || [];
    const payments = paymentResult.data || [];

    const totalExpenses = invoices.reduce(
      (sum, item) => sum + (item.total_amount || 0),
      0
    );
    const outstanding = invoices.reduce((sum, item) => {
      if (item.status === "paid") return sum;
      return sum + (item.total_amount || 0);
    }, 0);
    const inputVat = taxInvoices.reduce(
      (sum, item) => sum + (item.vat_amount || 0),
      0
    );
    const outputVat = receipts.reduce(
      (sum, item) => sum + (item.vat_amount || 0),
      0
    );
    const netVat = outputVat - inputVat;
    const whtTotal = invoices.reduce(
      (sum, item) => sum + ((item as any).wht_amount || 0),
      0
    );

    const vendorTotals = new Map<string, number>();
    invoices.forEach((invoice) => {
      const name = (invoice as any).vendors?.name || "ไม่ระบุ";
      const prev = vendorTotals.get(name) || 0;
      vendorTotals.set(name, prev + (invoice.total_amount || 0));
    });

    const vendors = Array.from(vendorTotals.entries())
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);

    return NextResponse.json({
      summary: {
        totalExpenses,
        outstanding,
        inputVat,
        outputVat,
        netVat,
        whtTotal
      },
      vendors,
      payments: payments.map((item) => ({
        id: item.id,
        amount: item.amount,
        paidAt: item.paid_at,
        status: item.status,
        invoiceNo: (item as any).invoices?.invoice_no || null,
        vendorName: (item as any).invoices?.vendors?.name || null
      })),
      invoices: invoices.map((item) => ({
        id: item.id,
        invoiceNo: item.invoice_no,
        totalAmount: item.total_amount,
        status: item.status,
        issueDate: item.issue_date,
        vendorName: (item as any).vendors?.name || null
      })),
      receipts: receipts.map((item) => ({
        id: item.id,
        totalAmount: item.total_amount,
        customerName: item.customer_name,
        issueDate: item.issue_date
      }))
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
