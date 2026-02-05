"use client";

import { useEffect, useState } from "react";

type ReportPayload = {
  summary: {
    totalExpenses: number;
    outstanding: number;
    inputVat: number;
    outputVat: number;
    netVat: number;
    whtTotal: number;
  };
  invoices: {
    id: string;
    invoiceNo: string | null;
    totalAmount: number | null;
    status: string;
    issueDate: string | null;
    vendorName: string | null;
  }[];
  receipts: {
    id: string;
    totalAmount: number | null;
    customerName: string | null;
    issueDate: string | null;
  }[];
};

const formatBaht = (value: number | null | undefined) => {
  if (value === null || value === undefined) return "-";
  return value.toLocaleString("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 0
  });
};

export default function TaxReport() {
  const [data, setData] = useState<ReportPayload | null>(null);

  useEffect(() => {
    const load = async () => {
      const response = await fetch("/api/dashboard");
      const payload = await response.json();
      setData(payload);
    };
    load();
  }, []);

  if (!data) {
    return <div className="loading">กำลังโหลดรายงาน...</div>;
  }

  return (
    <div className="report-shell">
      <div className="report-actions">
        <button className="button secondary" onClick={() => window.print()}>
          ดาวน์โหลด PDF
        </button>
      </div>
      <div className="report-page">
        <header className="report-head">
          <div>
            <h1>รายงานภาษีสรุป (Tax Summary)</h1>
            <p>ข้อมูลปี 2025 - 01/2026</p>
          </div>
          <div className="report-badge">VicThai AI</div>
        </header>

        <section className="report-grid">
          <div>
            <span>ค่าใช้จ่ายทั้งหมด</span>
            <strong>{formatBaht(data.summary.totalExpenses)}</strong>
          </div>
          <div>
            <span>ภาษีซื้อ (Input VAT)</span>
            <strong>{formatBaht(data.summary.inputVat)}</strong>
          </div>
          <div>
            <span>ภาษีขาย (Output VAT)</span>
            <strong>{formatBaht(data.summary.outputVat)}</strong>
          </div>
          <div>
            <span>ภาษีสุทธิ</span>
            <strong>{formatBaht(data.summary.netVat)}</strong>
          </div>
          <div>
            <span>ภาษีหัก ณ ที่จ่าย</span>
            <strong>{formatBaht(data.summary.whtTotal)}</strong>
          </div>
          <div>
            <span>หนี้ค้างจ่าย</span>
            <strong>{formatBaht(data.summary.outstanding)}</strong>
          </div>
        </section>

        <section className="report-section">
          <h2>ใบแจ้งหนี้ล่าสุด</h2>
          <div className="report-table">
            {data.invoices.slice(0, 8).map((invoice) => (
              <div key={invoice.id} className="report-row">
                <span>{invoice.issueDate || "-"}</span>
                <span>{invoice.invoiceNo || "-"}</span>
                <span>{invoice.vendorName || "-"}</span>
                <span>{formatBaht(invoice.totalAmount)}</span>
                <span>{invoice.status}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="report-section">
          <h2>ใบเสร็จรับเงิน (ภาษีขาย)</h2>
          <div className="report-table">
            {data.receipts.slice(0, 8).map((receipt) => (
              <div key={receipt.id} className="report-row">
                <span>{receipt.issueDate || "-"}</span>
                <span>{receipt.customerName || "-"}</span>
                <span>{formatBaht(receipt.totalAmount)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
