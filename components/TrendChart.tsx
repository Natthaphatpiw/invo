"use client";

import { useMemo } from "react";

type TrendPoint = {
  month: string;
  expenses: number;
  receipts: number;
};

type TrendChartProps = {
  invoices: { issueDate: string | null; totalAmount: number | null }[];
  receipts: { issueDate: string | null; totalAmount: number | null }[];
};

const monthLabel = (date: Date) =>
  date.toLocaleString("th-TH", { month: "short", year: "2-digit" });

const buildTrend = (data: TrendPoint[], width: number, height: number) => {
  const maxValue =
    Math.max(
      ...data.map((item) => Math.max(item.expenses, item.receipts, 0))
    ) || 1;
  const padding = 24;
  const usableWidth = width - padding * 2;
  const usableHeight = height - padding * 2;
  const step = data.length > 1 ? usableWidth / (data.length - 1) : 0;

  const buildPath = (values: number[]) => {
    return values
      .map((value, index) => {
        const x = padding + index * step;
        const ratio = value / maxValue;
        const y = padding + (1 - ratio) * usableHeight;
        return `${index === 0 ? "M" : "L"} ${x} ${y}`;
      })
      .join(" ");
  };

  return {
    maxValue,
    expensesPath: buildPath(data.map((item) => item.expenses)),
    receiptsPath: buildPath(data.map((item) => item.receipts))
  };
};

export default function TrendChart({ invoices, receipts }: TrendChartProps) {
  const trendData = useMemo(() => {
    const buckets = new Map<string, TrendPoint>();

    const add = (dateValue: string | null, type: "expenses" | "receipts", amount: number | null) => {
      if (!dateValue || !amount) return;
      const date = new Date(dateValue);
      if (Number.isNaN(date.getTime())) return;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const label = monthLabel(date);
      if (!buckets.has(key)) {
        buckets.set(key, { month: label, expenses: 0, receipts: 0 });
      }
      const item = buckets.get(key)!;
      item[type] += amount;
    };

    invoices.forEach((invoice) => add(invoice.issueDate, "expenses", invoice.totalAmount));
    receipts.forEach((receipt) => add(receipt.issueDate, "receipts", receipt.totalAmount));

    return Array.from(buckets.entries())
      .sort(([a], [b]) => (a > b ? 1 : -1))
      .map(([, value]) => value);
  }, [invoices, receipts]);

  if (trendData.length === 0) {
    return <div className="loading">ยังไม่มีข้อมูลสำหรับกราฟเทรนด์</div>;
  }

  const width = 640;
  const height = 220;
  const { expensesPath, receiptsPath } = buildTrend(trendData, width, height);

  return (
    <div className="trend-card">
      <div className="trend-head">
        <div>
          <h3>กราฟเทรนด์รายเดือน</h3>
          <p>ค่าใช้จ่ายเทียบรายรับ (ยอดใบเสร็จ)</p>
        </div>
        <div className="trend-legend">
          <span className="legend expenses">ค่าใช้จ่าย</span>
          <span className="legend receipts">รายรับ</span>
        </div>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="trend-chart">
        <path d={expensesPath} className="line expenses" />
        <path d={receiptsPath} className="line receipts" />
      </svg>
      <div className="trend-axis">
        {trendData.map((item) => (
          <span key={item.month}>{item.month}</span>
        ))}
      </div>
    </div>
  );
}
