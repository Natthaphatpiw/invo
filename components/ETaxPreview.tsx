"use client";

import { useEffect, useState } from "react";

type ETaxPayload = {
  org: {
    name: string | null;
    taxId: string | null;
  } | null;
  taxInvoice: {
    taxInvoiceNo: string | null;
    invoiceNo: string | null;
    issueDate: string | null;
    totalAmount: number | null;
    vatAmount: number | null;
    vatRate: number | null;
    vendorName: string | null;
    vendorTaxId: string | null;
  } | null;
};

const formatBaht = (value: number | null | undefined) => {
  if (value === null || value === undefined) return "-";
  return value.toLocaleString("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 0
  });
};

export default function ETaxPreview() {
  const [data, setData] = useState<ETaxPayload | null>(null);

  useEffect(() => {
    const load = async () => {
      const response = await fetch("/api/etax");
      const payload = await response.json();
      setData(payload);
    };
    load();
  }, []);

  if (!data) {
    return <div className="loading">กำลังโหลด e-Tax...</div>;
  }

  const tax = data.taxInvoice;

  return (
    <div className="report-shell">
      <div className="report-actions">
        <button className="button secondary" onClick={() => window.print()}>
          ดาวน์โหลด PDF
        </button>
      </div>
      <div className="report-page etax">
        <header className="report-head">
          <div>
            <h1>e-Tax Invoice (Preview)</h1>
            <p>ตัวอย่างรูปแบบ PDF</p>
          </div>
          <div className="report-badge">VicThai AI</div>
        </header>

        <section className="etax-grid">
          <div>
            <span>ผู้ขาย (Vendor)</span>
            <strong>{tax?.vendorName || "-"}</strong>
            <div>Tax ID: {tax?.vendorTaxId || "-"}</div>
          </div>
          <div>
            <span>ผู้ซื้อ (Buyer)</span>
            <strong>{data.org?.name || "-"}</strong>
            <div>Tax ID: {data.org?.taxId || "-"}</div>
          </div>
          <div>
            <span>เลขที่ใบกำกับภาษี</span>
            <strong>{tax?.taxInvoiceNo || "-"}</strong>
          </div>
          <div>
            <span>อ้างอิงใบแจ้งหนี้</span>
            <strong>{tax?.invoiceNo || "-"}</strong>
          </div>
          <div>
            <span>วันที่ออก</span>
            <strong>{tax?.issueDate || "-"}</strong>
          </div>
          <div>
            <span>VAT Rate</span>
            <strong>{tax?.vatRate ? `${tax?.vatRate}%` : "-"}</strong>
          </div>
        </section>

        <section className="etax-total">
          <div>
            <span>VAT</span>
            <strong>{formatBaht(tax?.vatAmount)}</strong>
          </div>
          <div>
            <span>ยอดรวมสุทธิ</span>
            <strong>{formatBaht(tax?.totalAmount)}</strong>
          </div>
        </section>

        <section className="etax-footer">
          <div>หมายเหตุ: เอกสารนี้เป็นตัวอย่างสำหรับ demo เท่านั้น</div>
        </section>
      </div>
    </div>
  );
}
