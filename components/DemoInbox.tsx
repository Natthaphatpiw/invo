"use client";

import { useMemo, useState } from "react";

const invoices = [
  {
    id: "INV-24017",
    vendor: "บริษัท สยามโฮมมาร์ท จำกัด",
    date: "10 ม.ค. 2026",
    due: "25 ม.ค. 2026",
    taxId: "0105551234567",
    amount: 128000,
    vat: 7,
    whtRate: 3,
    whtAmount: 3600,
    netPayable: 124400,
    confidence: 98,
    status: "No-touch ready",
    category: "วัสดุก่อสร้าง"
  },
  {
    id: "INV-24018",
    vendor: "หจก. เอ็มพี เซอร์วิส",
    date: "12 ม.ค. 2026",
    due: "20 ม.ค. 2026",
    taxId: "0123456789012",
    amount: 54000,
    vat: 7,
    whtRate: 3,
    whtAmount: 1514,
    netPayable: 52486,
    confidence: 94,
    status: "Need review",
    category: "บริการรายเดือน"
  },
  {
    id: "INV-24019",
    vendor: "บริษัท โอเชี่ยนฟู้ด จำกัด",
    date: "15 ม.ค. 2026",
    due: "30 ม.ค. 2026",
    taxId: "0105567890123",
    amount: 76000,
    vat: 7,
    whtRate: 1,
    whtAmount: 710,
    netPayable: 75290,
    confidence: 96,
    status: "Auto-match PO",
    category: "วัตถุดิบอาหาร"
  },
  {
    id: "INV-24020",
    vendor: "บริษัท บลูเทค โซลูชันส์ จำกัด",
    date: "18 ม.ค. 2026",
    due: "01 ก.พ. 2026",
    taxId: "0105560008899",
    amount: 32000,
    vat: 7,
    whtRate: 3,
    whtAmount: 897,
    netPayable: 31103,
    confidence: 91,
    status: "Missing QR",
    category: "บริการซอฟต์แวร์"
  }
];

const formatBaht = (value: number) =>
  value.toLocaleString("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 0
  });

export default function DemoInbox() {
  const [activeId, setActiveId] = useState(invoices[0].id);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const active = useMemo(
    () => invoices.find((invoice) => invoice.id === activeId) ?? invoices[0],
    [activeId]
  );

  const simulate = () => {
    setProcessingId(activeId);
    window.setTimeout(() => {
      setProcessingId(null);
    }, 700);
  };

  const isProcessing = processingId === activeId;
  const baseAmount = active.amount / (1 + active.vat / 100);
  const vatAmount = active.amount - baseAmount;

  return (
    <div className="demo-shell">
      <div className="demo-list">
        {invoices.map((invoice) => (
          <button
            key={invoice.id}
            type="button"
            className={`demo-item ${
              invoice.id === activeId ? "active" : ""
            }`}
            onClick={() => setActiveId(invoice.id)}
          >
            <strong>{invoice.vendor}</strong>
            <div style={{ fontSize: "12px", color: "#6b6b73" }}>
              {invoice.id} · {invoice.category}
            </div>
            <div style={{ marginTop: "8px", fontWeight: 600 }}>
              {formatBaht(invoice.amount)}
            </div>
          </button>
        ))}
      </div>

      <div className="demo-detail">
        <div>
          <span className="tag">{active.status}</span>
        </div>
        <div>
          <h3 style={{ margin: "0 0 6px" }}>{active.vendor}</h3>
          <div style={{ color: "#6b6b73", fontSize: "14px" }}>
            เลขที่ใบกำกับ {active.id} · วันที่ {active.date}
          </div>
        </div>

        <div className="detail-row">
          <span>Tax ID</span>
          <strong>{active.taxId}</strong>
        </div>
        <div className="detail-row">
          <span>ยอดก่อนภาษี</span>
          <strong>{formatBaht(Math.round(baseAmount))}</strong>
        </div>
        <div className="detail-row">
          <span>VAT {active.vat}%</span>
          <strong>{formatBaht(Math.round(vatAmount))}</strong>
        </div>
        <div className="detail-row">
          <span>ภาษีหัก ณ ที่จ่าย {active.whtRate}%</span>
          <strong>-{formatBaht(active.whtAmount)}</strong>
        </div>
        <div className="detail-row">
          <span>ยอดชำระสุทธิ</span>
          <strong>{formatBaht(active.netPayable)}</strong>
        </div>
        <div className="detail-row">
          <span>Due date</span>
          <strong>{active.due}</strong>
        </div>

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <button type="button" className="button primary" onClick={simulate}>
            {isProcessing ? "กำลังประมวลผล..." : "Run AI ตรวจซ้ำ"}
          </button>
          <button type="button" className="button secondary">
            ส่งอนุมัติ
          </button>
        </div>
        <div style={{ fontSize: "13px", color: "#6b6b73" }}>
          AI confidence: {isProcessing ? "กำลังคำนวณ" : `${active.confidence}%`}
        </div>
      </div>
    </div>
  );
}
