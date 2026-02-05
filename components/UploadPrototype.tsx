"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const docTypes = [
  {
    id: "invoice",
    label: "ใบแจ้งหนี้",
    desc: "ซื้อสินค้า/บริการจาก supplier"
  },
  {
    id: "tax_invoice",
    label: "ใบกำกับภาษี",
    desc: "ใช้ยืนยันภาษีซื้อ + จับคู่ใบแจ้งหนี้"
  },
  {
    id: "receipt",
    label: "ใบเสร็จรับเงิน",
    desc: "บันทึกภาษีขาย"
  }
] as const;

type DocType = (typeof docTypes)[number]["id"];

type InvoiceRecord = {
  id: string;
  status: string;
  invoiceNo: string | null;
  issueDate: string | null;
  dueDate: string | null;
  vendorName: string | null;
  vendorTaxId: string | null;
  buyerTaxId: string | null;
  description: string | null;
  subtotalAmount: number | null;
  vatRate: number | null;
  vatAmount: number | null;
  totalAmount: number | null;
  whtRate: number | null;
  whtAmount: number | null;
  netAmount: number | null;
};

type TaxInvoiceRecord = {
  id: string;
  taxInvoiceNo: string | null;
  invoiceNo: string | null;
  issueDate: string | null;
  vendorName: string | null;
  vendorTaxId: string | null;
  totalAmount: number | null;
  vatRate: number | null;
  vatAmount: number | null;
  validationStatus: "pass" | "fail";
};

type ReceiptRecord = {
  id: string;
  receiptNo: string | null;
  issueDate: string | null;
  customerName: string | null;
  customerTaxId: string | null;
  totalAmount: number | null;
  vatRate: number | null;
  vatAmount: number | null;
};

type ProcessResponse = {
  docType: DocType;
  documentId: string;
  record: InvoiceRecord | TaxInvoiceRecord | ReceiptRecord;
  matchSuggestion?: {
    id: string;
    invoiceNo: string;
    totalAmount: number;
    vendorName: string | null;
  } | null;
};

type EmailDraft = { subject: string; body: string };

const formatBaht = (value: number | null | undefined) => {
  if (value === null || value === undefined) return "-";
  return value.toLocaleString("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 0
  });
};

export default function UploadPrototype() {
  const [docType, setDocType] = useState<DocType>("invoice");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<"pdf" | "image" | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">(
    "idle"
  );
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessResponse | null>(null);

  const [showPayModal, setShowPayModal] = useState(false);
  const [payerEmail, setPayerEmail] = useState("");
  const [vendorEmail, setVendorEmail] = useState("");
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [useAiEmail, setUseAiEmail] = useState(true);
  const [customEmail, setCustomEmail] = useState("");
  const [emailDraft, setEmailDraft] = useState<EmailDraft | null>(null);
  const [emailLoading, setEmailLoading] = useState(false);
  const [paymentSent, setPaymentSent] = useState(false);

  const reset = () => {
    setStatus("idle");
    setError(null);
    setResult(null);
    setFile(null);
    setPreviewUrl(null);
    setPreviewType(null);
    setEmailDraft(null);
    setPaymentSent(false);
    setShowPayModal(false);
    setPayerEmail("");
    setVendorEmail("");
    setSlipFile(null);
    setUseAiEmail(true);
    setCustomEmail("");
  };

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] || null;
    setFile(selected);
    setResult(null);
    setError(null);
    if (selected) {
      const url = URL.createObjectURL(selected);
      setPreviewUrl(url);
      const isPdf =
        selected.type.includes("pdf") ||
        selected.name.toLowerCase().endsWith(".pdf");
      setPreviewType(isPdf ? "pdf" : "image");
    }
  };

  const handleSubmit = async () => {
    if (!file) return;
    setStatus("loading");
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("docType", docType);

      const response = await fetch("/api/process", {
        method: "POST",
        body: formData
      });

      const payload = (await response.json()) as ProcessResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || "Processing failed");
      }

      setResult(payload);
      setStatus("done");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  const handlePayLater = () => {
    reset();
  };

  const generateEmailDraft = async () => {
    if (!result || result.docType !== "invoice") return;
    const record = result.record as InvoiceRecord;
    setEmailLoading(true);
    setEmailDraft(null);

    if (useAiEmail) {
      try {
        const response = await fetch("/api/email-draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            vendorEmail,
            payerEmail,
            invoiceNo: record.invoiceNo,
            totalAmount: record.totalAmount,
            netAmount: record.netAmount,
            slipName: slipFile?.name || null
          })
        });
        const payload = (await response.json()) as EmailDraft & {
          error?: string;
        };
        if (!response.ok) {
          throw new Error(payload.error || "AI draft failed");
        }
        setEmailDraft(payload);
      } catch (err) {
        setEmailDraft({
          subject: "ยืนยันการชำระเงิน (Template)",
          body: customEmail || "เรียนทีมบัญชี\n\nแจ้งยืนยันการชำระเงินเรียบร้อยแล้ว"
        });
      }
    } else {
      setEmailDraft({
        subject: "ยืนยันการชำระเงิน",
        body:
          customEmail ||
          "เรียนทีมบัญชี\n\nขอแจ้งยืนยันการชำระเงินตามใบแจ้งหนี้แนบค่ะ"
      });
    }

    setEmailLoading(false);
  };

  const handleConfirmPayment = async () => {
    if (!result || result.docType !== "invoice") return;
    const record = result.record as InvoiceRecord;

    await fetch("/api/pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        invoiceId: record.id,
        amount: record.netAmount || record.totalAmount,
        payerEmail,
        slipName: slipFile?.name || null,
        emailSubject: emailDraft?.subject || null,
        emailBody: emailDraft?.body || null
      })
    });

    setPaymentSent(true);
    setTimeout(() => {
      reset();
    }, 800);
  };

  const handleConfirmTaxInvoice = async () => {
    if (!result || result.docType !== "tax_invoice") return;
    const record = result.record as TaxInvoiceRecord;
    const invoiceId = result.matchSuggestion?.id;
    if (!invoiceId) return;

    await fetch("/api/confirm-tax-invoice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        taxInvoiceId: record.id,
        invoiceId
      })
    });

    reset();
  };

  const infoRows = useMemo(() => {
    if (!result) return [];

    if (result.docType === "invoice") {
      const record = result.record as InvoiceRecord;
      return [
        { label: "เลขที่ใบแจ้งหนี้", value: record.invoiceNo },
        { label: "วันที่ออก", value: record.issueDate },
        { label: "Vendor", value: record.vendorName },
        { label: "Tax ID", value: record.vendorTaxId },
        { label: "รายละเอียด", value: record.description },
        { label: "ยอดก่อน VAT", value: formatBaht(record.subtotalAmount) },
        { label: "VAT", value: formatBaht(record.vatAmount) },
        { label: "รวมทั้งสิ้น", value: formatBaht(record.totalAmount) },
        { label: "WHT", value: formatBaht(record.whtAmount) },
        { label: "ยอดชำระสุทธิ", value: formatBaht(record.netAmount) }
      ];
    }

    if (result.docType === "tax_invoice") {
      const record = result.record as TaxInvoiceRecord;
      return [
        { label: "เลขที่ใบกำกับภาษี", value: record.taxInvoiceNo },
        { label: "อ้างอิงใบแจ้งหนี้", value: record.invoiceNo },
        { label: "วันที่ออก", value: record.issueDate },
        { label: "Vendor", value: record.vendorName },
        { label: "Tax ID", value: record.vendorTaxId },
        { label: "ยอดรวม", value: formatBaht(record.totalAmount) },
        { label: "VAT", value: formatBaht(record.vatAmount) }
      ];
    }

    const record = result.record as ReceiptRecord;
    return [
      { label: "เลขที่ใบเสร็จ", value: record.receiptNo },
      { label: "วันที่ออก", value: record.issueDate },
      { label: "ลูกค้า", value: record.customerName },
      { label: "Tax ID ลูกค้า", value: record.customerTaxId },
      { label: "ยอดรวม", value: formatBaht(record.totalAmount) },
      { label: "VAT", value: formatBaht(record.vatAmount) }
    ];
  }, [result]);

  return (
    <div className="prototype-shell">
      <div className="upload-card">
        <div className="upload-head">
          <div>
            <span className="badge">VicThai AI Prototype</span>
            <h1>อัปโหลด PDF เพื่อสกัดข้อมูลด้วย AI</h1>
            <p>
              เลือกประเภทเอกสารก่อนอัปโหลด แล้วกดส่งเพื่อให้ AI อ่านข้อมูล
            </p>
          </div>
          <Link className="button secondary" href="/dashboard">
            ไปหน้า Dashboard
          </Link>
        </div>

        <div className="doc-options">
          {docTypes.map((type) => (
            <label
              key={type.id}
              className={`doc-option ${docType === type.id ? "active" : ""}`}
            >
              <input
                type="radio"
                name="docType"
                value={type.id}
                checked={docType === type.id}
                onChange={() => setDocType(type.id)}
              />
              <div>
                <strong>{type.label}</strong>
                <span>{type.desc}</span>
              </div>
            </label>
          ))}
        </div>

        <div className="upload-controls">
          <label className="file-picker">
            เลือกไฟล์ PDF หรือรูปภาพ
            <input
              type="file"
              accept="application/pdf,image/*"
              onChange={handleFileChange}
            />
          </label>
          <button
            className="button primary"
            disabled={!file || status === "loading"}
            onClick={handleSubmit}
          >
            {status === "loading" ? "กำลังประมวลผล..." : "ส่งให้ AI"}
          </button>
        </div>

        {file && (
          <div className="upload-meta">
            ไฟล์ที่เลือก: <strong>{file.name}</strong>
          </div>
        )}

        {status === "error" && (
          <div className="alert error">{error || "เกิดข้อผิดพลาด"}</div>
        )}
      </div>

      {previewUrl && (
        <div className="preview-panel">
          <div className="preview-head">
            <strong>{previewType === "image" ? "Image Preview" : "PDF Preview"}</strong>
            <span>ตรวจไฟล์ก่อนส่ง AI</span>
          </div>
          {previewType === "image" ? (
            <img className="preview-frame image" src={previewUrl} alt="Preview" />
          ) : (
            <iframe className="preview-frame" src={previewUrl} title="PDF Preview" />
          )}
        </div>
      )}

      {result && (
        <div className="result-card">
          <div className="result-head">
            <strong>ผลลัพธ์จาก AI</strong>
            <span>
              {result.docType === "invoice"
                ? "ใบแจ้งหนี้พร้อมจ่าย"
                : result.docType === "tax_invoice"
                ? "ใบกำกับภาษีผ่านการตรวจสอบ"
                : "บันทึกภาษีขายเรียบร้อย"}
            </span>
          </div>
          <div className="result-grid">
            {infoRows.map((row) => (
              <div key={row.label} className="result-row">
                <span>{row.label}</span>
                <strong>{row.value || "-"}</strong>
              </div>
            ))}
          </div>

          {result.docType === "invoice" && (
            <div className="result-actions">
              <button
                className="button primary"
                onClick={() => setShowPayModal(true)}
              >
                จ่ายบิลทันที
              </button>
              <button className="button secondary" onClick={handlePayLater}>
                จ่ายทีหลัง
              </button>
            </div>
          )}

          {result.docType === "tax_invoice" && (
            <div className="result-actions">
              <div className="match-info">
                {result.matchSuggestion ? (
                  <>
                    พบใบแจ้งหนี้ที่ตรงกัน: {result.matchSuggestion.invoiceNo}
                  </>
                ) : (
                  <>ไม่พบใบแจ้งหนี้ที่ตรงกัน</>
                )}
              </div>
              <button
                className="button primary"
                disabled={!result.matchSuggestion}
                onClick={handleConfirmTaxInvoice}
              >
                ยืนยันจับคู่
              </button>
              <button className="button secondary" onClick={reset}>
                กลับหน้าแรก
              </button>
            </div>
          )}

          {result.docType === "receipt" && (
            <div className="result-actions">
              <button className="button primary" onClick={reset}>
                กลับหน้าแรก
              </button>
            </div>
          )}
        </div>
      )}

      {showPayModal && result?.docType === "invoice" && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <h3>จ่ายบิลด้วย QR (Mock)</h3>
              <button
                className="button secondary"
                onClick={() => setShowPayModal(false)}
              >
                ปิด
              </button>
            </div>

            <div className="modal-body">
              <div className="qr-box">
                <span>QR Code</span>
              </div>

              <div className="modal-fields">
                <label>
                  อีเมลผู้ขาย
                  <input
                    type="email"
                    value={vendorEmail}
                    onChange={(event) => setVendorEmail(event.target.value)}
                    placeholder="supplier@email.com"
                  />
                </label>
                <label>
                  อีเมลผู้จ่าย
                  <input
                    type="email"
                    value={payerEmail}
                    onChange={(event) => setPayerEmail(event.target.value)}
                    placeholder="accounts@yourcompany.com"
                  />
                </label>
                <label>
                  อัปโหลดสลิป
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(event) =>
                      setSlipFile(event.target.files?.[0] || null)
                    }
                  />
                </label>
                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={useAiEmail}
                    onChange={(event) => setUseAiEmail(event.target.checked)}
                  />
                  ให้ AI เขียนอีเมลยืนยันให้
                </label>
                {!useAiEmail && (
                  <textarea
                    value={customEmail}
                    onChange={(event) => setCustomEmail(event.target.value)}
                    placeholder="พิมพ์ข้อความอีเมลยืนยัน..."
                  />
                )}
              </div>
            </div>

            <div className="modal-actions">
              <button
                className="button secondary"
                onClick={generateEmailDraft}
              >
                {emailLoading ? "กำลังสร้าง..." : "สร้างอีเมลตัวอย่าง"}
              </button>
            </div>

            {emailDraft && (
              <div className="email-preview">
                <strong>ตัวอย่างอีเมลที่จะส่ง (Mock)</strong>
                <div className="email-box">
                  <div>Subject: {emailDraft.subject}</div>
                  <pre>{emailDraft.body}</pre>
                </div>
                <button
                  className="button primary"
                  onClick={handleConfirmPayment}
                  disabled={paymentSent}
                >
                  {paymentSent ? "ส่งแล้ว" : "ส่งอีเมลยืนยัน"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
