export type DocType = "invoice" | "tax_invoice" | "receipt";

const baseRules = `คุณคือระบบ OCR/Extraction สำหรับเอกสารการเงินไทย
ตอบกลับเป็น JSON เท่านั้น ห้ามมีข้อความอื่น
ใช้วันที่รูปแบบ YYYY-MM-DD
จำนวนเงินเป็นตัวเลข (ไม่ต้องใส่สัญลักษณ์สกุลเงิน)
ถ้าไม่พบให้ใส่ null`;

export function buildPrompt(docType: DocType) {
  if (docType === "invoice") {
    return `${baseRules}

เอกสารคือ: ใบแจ้งหนี้ (Invoice)
ต้องการ JSON schema:
{
  "doc_type": "invoice",
  "invoice_no": string | null,
  "issue_date": string | null,
  "due_date": string | null,
  "vendor_name": string | null,
  "vendor_tax_id": string | null,
  "buyer_name": string | null,
  "buyer_tax_id": string | null,
  "description": string | null,
  "subtotal_amount": number | null,
  "vat_rate": number | null,
  "vat_amount": number | null,
  "total_amount": number | null,
  "wht_rate": number | null,
  "wht_amount": number | null,
  "net_amount": number | null,
  "currency": "THB"
}`;
  }

  if (docType === "tax_invoice") {
    return `${baseRules}

เอกสารคือ: ใบกำกับภาษี (Tax Invoice)
ต้องการ JSON schema:
{
  "doc_type": "tax_invoice",
  "tax_invoice_no": string | null,
  "invoice_no": string | null,
  "issue_date": string | null,
  "vendor_name": string | null,
  "vendor_tax_id": string | null,
  "buyer_name": string | null,
  "buyer_tax_id": string | null,
  "subtotal_amount": number | null,
  "vat_rate": number | null,
  "vat_amount": number | null,
  "total_amount": number | null,
  "validation_status": "pass" | "fail",
  "validation_notes": string | null,
  "currency": "THB"
}`;
  }

  return `${baseRules}

เอกสารคือ: ใบเสร็จรับเงิน (Receipt)
ต้องการ JSON schema:
{
  "doc_type": "receipt",
  "receipt_no": string | null,
  "issue_date": string | null,
  "seller_name": string | null,
  "seller_tax_id": string | null,
  "buyer_name": string | null,
  "buyer_tax_id": string | null,
  "subtotal_amount": number | null,
  "vat_rate": number | null,
  "vat_amount": number | null,
  "total_amount": number | null,
  "currency": "THB"
}`;
}

export function safeJsonParse<T>(input: string): T | null {
  try {
    return JSON.parse(input) as T;
  } catch (error) {
    const match = input.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function toNumber(value: unknown) {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const cleaned = value.replace(/[^0-9.-]/g, "");
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function toDateString(value: unknown) {
  if (!value) return null;
  if (typeof value === "string") return value;
  return null;
}
