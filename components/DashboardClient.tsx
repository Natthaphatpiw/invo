"use client";

import { useEffect, useMemo, useState } from "react";
import TrendChart from "@/components/TrendChart";

type DashboardPayload = {
  summary: {
    totalExpenses: number;
    outstanding: number;
    inputVat: number;
    outputVat: number;
    netVat: number;
    whtTotal: number;
  };
  vendors: { name: string; total: number }[];
  payments: {
    id: string;
    amount: number;
    paidAt: string;
    status: string;
    invoiceNo: string | null;
    vendorName: string | null;
  }[];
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

const rangeOptions = [
  { id: "all", label: "ทั้งหมด" },
  { id: "30", label: "30 วันล่าสุด" },
  { id: "90", label: "90 วันล่าสุด" },
  { id: "365", label: "365 วันล่าสุด" },
  { id: "custom", label: "กำหนดเอง" }
] as const;

type RangeId = (typeof rangeOptions)[number]["id"];

export default function DashboardClient() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<RangeId>("all");
  const [start, setStart] = useState<string>("");
  const [end, setEnd] = useState<string>("");
  const [showTaxSummary, setShowTaxSummary] = useState(false);
  const [activePaymentId, setActivePaymentId] = useState<string | null>(null);

  const query = useMemo(() => {
    if (range === "all") {
      return "";
    }
    if (range !== "custom") {
      const days = Number(range);
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - days);
      return `start=${startDate.toISOString().slice(0, 10)}&end=${endDate
        .toISOString()
        .slice(0, 10)}`;
    }
    if (start && end) {
      return `start=${start}&end=${end}`;
    }
    return "";
  }, [range, start, end]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const response = await fetch(`/api/dashboard?${query}`);
      const payload = await response.json();
      setData(payload);
      setLoading(false);
    };
    load();
  }, [query]);

  if (loading || !data) {
    return <div className="loading">กำลังโหลดข้อมูล...</div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-controls">
        <div>
          <h1>Dashboard SME</h1>
          <p>สรุปค่าใช้จ่าย เจ้าหนี้ และภาษีตามช่วงเวลา</p>
        </div>
        <div className="range-controls">
          {rangeOptions.map((option) => (
            <button
              key={option.id}
              className={`button secondary ${
                range === option.id ? "active" : ""
              }`}
              onClick={() => setRange(option.id)}
            >
              {option.label}
            </button>
          ))}
          {range === "custom" && (
            <div className="custom-range">
              <input
                type="date"
                value={start}
                onChange={(event) => setStart(event.target.value)}
              />
              <input
                type="date"
                value={end}
                onChange={(event) => setEnd(event.target.value)}
              />
            </div>
          )}
        </div>
      </div>

      <div className="summary-grid">
        <div className="summary-card">
          <span>ค่าใช้จ่ายทั้งหมด</span>
          <strong>{formatBaht(data.summary.totalExpenses)}</strong>
        </div>
        <div className="summary-card">
          <span>หนี้ค้างจ่าย</span>
          <strong>{formatBaht(data.summary.outstanding)}</strong>
        </div>
        <div className="summary-card">
          <span>ภาษีหัก ณ ที่จ่าย</span>
          <strong>{formatBaht(data.summary.whtTotal)}</strong>
        </div>
      </div>

      <TrendChart invoices={data.invoices} receipts={data.receipts} />

      <div className="dashboard-grid">
        <div className="panel">
          <h3>เจ้าหนี้การค้า</h3>
          <ul>
            {data.vendors.map((vendor) => (
              <li key={vendor.name}>
                <span>{vendor.name}</span>
                <strong>{formatBaht(vendor.total)}</strong>
              </li>
            ))}
          </ul>
        </div>
        <div className="panel">
          <h3>รายการจ่ายล่าสุด</h3>
          <ul>
            {data.payments.map((payment) => (
              <li
                key={payment.id}
                onClick={() => setActivePaymentId(payment.id)}
                style={{ cursor: "pointer" }}
              >
                <span>
                  {payment.vendorName || "Vendor"} · {payment.invoiceNo || "-"}
                </span>
                <strong>{formatBaht(payment.amount)}</strong>
              </li>
            ))}
          </ul>
          {activePaymentId && (
            <div className="detail-panel">
              {data.payments
                .filter((payment) => payment.id === activePaymentId)
                .map((payment) => (
                  <div key={payment.id}>
                    <div>Invoice: {payment.invoiceNo || "-"}</div>
                    <div>Vendor: {payment.vendorName || "-"}</div>
                    <div>Amount: {formatBaht(payment.amount)}</div>
                    <div>Status: {payment.status}</div>
                    <div>Paid at: {payment.paidAt?.slice(0, 10) || "-"}</div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      <div className="panel report-panel">
        <div>
          <h3>รายงานภาษี & e-Tax</h3>
          <p>ดาวน์โหลดรายงานภาษีหรือดูตัวอย่าง e-Tax (PDF-like)</p>
        </div>
        <div className="result-actions">
          <a className="button primary" href="/reports/tax">
            รายงานภาษีสรุป (PDF)
          </a>
          <a className="button secondary" href="/reports/e-tax">
            ตัวอย่าง e-Tax (PDF)
          </a>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3>สรุปภาษี</h3>
          <button
            className="button secondary"
            onClick={() => setShowTaxSummary((prev) => !prev)}
          >
            {showTaxSummary ? "ซ่อน" : "ดูสรุปภาษี"}
          </button>
        </div>
        {showTaxSummary && (
          <div className="tax-grid">
            <div>
              <span>ภาษีขาย (Output VAT)</span>
              <strong>{formatBaht(data.summary.outputVat)}</strong>
            </div>
            <div>
              <span>ภาษีซื้อ (Input VAT)</span>
              <strong>{formatBaht(data.summary.inputVat)}</strong>
            </div>
            <div>
              <span>ภาษีสุทธิ</span>
              <strong>{formatBaht(data.summary.netVat)}</strong>
            </div>
          </div>
        )}
      </div>

      <div className="panel">
        <h3>รายการใบแจ้งหนี้</h3>
        <div className="table">
          {data.invoices.map((invoice) => (
            <div key={invoice.id} className="table-row">
              <span>{invoice.invoiceNo || "-"}</span>
              <span>{invoice.vendorName || "ไม่ระบุ"}</span>
              <span>{formatBaht(invoice.totalAmount)}</span>
              <span>{invoice.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
