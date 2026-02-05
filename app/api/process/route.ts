import { NextResponse } from "next/server";
import { buildPrompt, safeJsonParse, toDateString, toNumber, type DocType } from "@/lib/extraction";
import { getOpenAIClient, OPENAI_MODEL } from "@/lib/openai";
import { getDemoOrgId, getSupabaseServerClient } from "@/lib/supabaseServer";

export const runtime = "nodejs";

const allowedDocTypes: DocType[] = ["invoice", "tax_invoice", "receipt"];

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const docTypeValue = String(formData.get("docType") || "");

    if (!allowedDocTypes.includes(docTypeValue as DocType)) {
      return NextResponse.json(
        { error: "Invalid docType" },
        { status: 400 }
      );
    }

    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Missing file" }, { status: 400 });
    }

    const isPdf =
      file.type.includes("pdf") || file.name.toLowerCase().endsWith(".pdf");
    const isImage =
      file.type.startsWith("image/") ||
      /\.(png|jpe?g|webp|gif)$/i.test(file.name);
    if (!isPdf && !isImage) {
      return NextResponse.json(
        { error: "Only PDF or image files are supported" },
        { status: 400 }
      );
    }

    const docType = docTypeValue as DocType;
    const prompt = buildPrompt(docType);
    const openai = getOpenAIClient();

    const inputContent: Array<
      | { type: "input_file"; file_id: string }
      | { type: "input_image"; image_url: string; detail: "low" | "high" | "auto" }
      | { type: "input_text"; text: string }
    > = [];

    if (isPdf) {
      const uploaded = await openai.files.create({
        file,
        purpose: "user_data"
      });
      inputContent.push({ type: "input_file", file_id: uploaded.id });
    } else {
      const buffer = Buffer.from(await file.arrayBuffer());
      const mime = file.type || "image/png";
      const base64 = buffer.toString("base64");
      inputContent.push({
        type: "input_image",
        image_url: `data:${mime};base64,${base64}`,
        detail: "auto"
      });
    }

    inputContent.push({ type: "input_text", text: prompt });

    const response = await openai.responses.create({
      model: OPENAI_MODEL,
      input: [
        {
          role: "user",
          content: inputContent
        }
      ]
    });

    const rawText = response.output_text || "";
    const extracted = safeJsonParse<Record<string, unknown>>(rawText);

    if (!extracted) {
      return NextResponse.json(
        { error: "AI output could not be parsed" },
        { status: 500 }
      );
    }

    const supabase = getSupabaseServerClient();
    const orgId = getDemoOrgId();

    const { data: documentRow, error: documentError } = await supabase
      .from("documents")
      .insert({
        org_id: orgId,
        doc_type: docType,
        file_name: file.name,
        extracted_json: extracted,
        status: "processed"
      })
      .select()
      .single();

    if (documentError || !documentRow) {
      throw new Error(documentError?.message || "Failed to save document");
    }

    if (docType === "invoice") {
      const vendorName = (extracted.vendor_name as string | null) || "Unknown";
      const vendorTaxId = (extracted.vendor_tax_id as string | null) || null;

      let vendorId: string | null = null;
      if (vendorTaxId) {
        const { data: vendor, error: vendorError } = await supabase
          .from("vendors")
          .upsert(
            {
              name: vendorName,
              tax_id: vendorTaxId
            },
            { onConflict: "tax_id" }
          )
          .select()
          .single();
        if (vendorError) throw new Error(vendorError.message);
        vendorId = vendor?.id ?? null;
      } else {
        const { data: vendor, error: vendorError } = await supabase
          .from("vendors")
          .insert({ name: vendorName })
          .select()
          .single();
        if (vendorError) throw new Error(vendorError.message);
        vendorId = vendor?.id ?? null;
      }

      const invoicePayload = {
        org_id: orgId,
        vendor_id: vendorId,
        document_id: documentRow.id,
        invoice_no: (extracted.invoice_no as string | null) || null,
        issue_date: toDateString(extracted.issue_date),
        due_date: toDateString(extracted.due_date),
        description: (extracted.description as string | null) || null,
        subtotal_amount: toNumber(extracted.subtotal_amount),
        vat_rate: toNumber(extracted.vat_rate),
        vat_amount: toNumber(extracted.vat_amount),
        total_amount: toNumber(extracted.total_amount),
        wht_rate: toNumber(extracted.wht_rate),
        wht_amount: toNumber(extracted.wht_amount),
        net_amount: toNumber(extracted.net_amount),
        currency: "THB",
        status: "pending_payment"
      };

      const { data: invoice, error: invoiceError } = await supabase
        .from("invoices")
        .insert(invoicePayload)
        .select()
        .single();

      if (invoiceError || !invoice) {
        throw new Error(invoiceError?.message || "Failed to save invoice");
      }

      return NextResponse.json({
        docType,
        documentId: documentRow.id,
        record: {
          id: invoice.id,
          status: invoice.status,
          invoiceNo: invoice.invoice_no,
          issueDate: invoice.issue_date,
          dueDate: invoice.due_date,
          vendorName,
          vendorTaxId,
          buyerTaxId: (extracted.buyer_tax_id as string | null) || null,
          description: invoice.description,
          subtotalAmount: invoice.subtotal_amount,
          vatRate: invoice.vat_rate,
          vatAmount: invoice.vat_amount,
          totalAmount: invoice.total_amount,
          whtRate: invoice.wht_rate,
          whtAmount: invoice.wht_amount,
          netAmount: invoice.net_amount
        }
      });
    }

    if (docType === "tax_invoice") {
      const vendorName = (extracted.vendor_name as string | null) || "Unknown";
      const vendorTaxId = (extracted.vendor_tax_id as string | null) || null;

      let vendorId: string | null = null;
      if (vendorTaxId) {
        const { data: vendor, error: vendorError } = await supabase
          .from("vendors")
          .upsert(
            {
              name: vendorName,
              tax_id: vendorTaxId
            },
            { onConflict: "tax_id" }
          )
          .select()
          .single();
        if (vendorError) throw new Error(vendorError.message);
        vendorId = vendor?.id ?? null;
      }

      const taxInvoicePayload = {
        org_id: orgId,
        vendor_id: vendorId,
        document_id: documentRow.id,
        tax_invoice_no: (extracted.tax_invoice_no as string | null) || null,
        invoice_no: (extracted.invoice_no as string | null) || null,
        issue_date: toDateString(extracted.issue_date),
        total_amount: toNumber(extracted.total_amount),
        vat_rate: toNumber(extracted.vat_rate),
        vat_amount: toNumber(extracted.vat_amount),
        status: "verified"
      };

      const { data: taxInvoice, error: taxInvoiceError } = await supabase
        .from("tax_invoices")
        .insert(taxInvoicePayload)
        .select()
        .single();

      if (taxInvoiceError || !taxInvoice) {
        throw new Error(taxInvoiceError?.message || "Failed to save tax invoice");
      }

      const { data: matchCandidate } = await supabase
        .from("invoices")
        .select("id, invoice_no, total_amount, vendors(name)")
        .eq("invoice_no", taxInvoice.invoice_no)
        .limit(1)
        .maybeSingle();

      return NextResponse.json({
        docType,
        documentId: documentRow.id,
        record: {
          id: taxInvoice.id,
          taxInvoiceNo: taxInvoice.tax_invoice_no,
          invoiceNo: taxInvoice.invoice_no,
          issueDate: taxInvoice.issue_date,
          vendorName,
          vendorTaxId,
          totalAmount: taxInvoice.total_amount,
          vatRate: taxInvoice.vat_rate,
          vatAmount: taxInvoice.vat_amount,
          validationStatus: "pass"
        },
        matchSuggestion: matchCandidate
          ? {
              id: matchCandidate.id,
              invoiceNo: matchCandidate.invoice_no,
              totalAmount: matchCandidate.total_amount,
              vendorName: (matchCandidate as any).vendors?.name || null
            }
          : null
      });
    }

    const receiptPayload = {
      org_id: orgId,
      document_id: documentRow.id,
      receipt_no: (extracted.receipt_no as string | null) || null,
      issue_date: toDateString(extracted.issue_date),
      customer_name: (extracted.buyer_name as string | null) || null,
      customer_tax_id: (extracted.buyer_tax_id as string | null) || null,
      subtotal_amount: toNumber(extracted.subtotal_amount),
      vat_rate: toNumber(extracted.vat_rate),
      vat_amount: toNumber(extracted.vat_amount),
      total_amount: toNumber(extracted.total_amount),
      tax_type: "output"
    };

    const { data: receipt, error: receiptError } = await supabase
      .from("receipts")
      .insert(receiptPayload)
      .select()
      .single();

    if (receiptError || !receipt) {
      throw new Error(receiptError?.message || "Failed to save receipt");
    }

    return NextResponse.json({
      docType,
      documentId: documentRow.id,
      record: {
        id: receipt.id,
        receiptNo: receipt.receipt_no,
        issueDate: receipt.issue_date,
        customerName: receipt.customer_name,
        customerTaxId: receipt.customer_tax_id,
        totalAmount: receipt.total_amount,
        vatRate: receipt.vat_rate,
        vatAmount: receipt.vat_amount
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
