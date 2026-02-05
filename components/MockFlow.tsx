"use client";

import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";

const steps = [
  {
    title: "Upload Invoice",
    desc: "รับไฟล์ PDF/ภาพจากอีเมลหรือสแกน"
  },
  {
    title: "OCR + LLM Extraction",
    desc: "ดึงเลขใบกำกับ, วันที่, Tax ID, VAT, WHT"
  },
  {
    title: "Tax Validation",
    desc: "ตรวจรูปแบบ RD + เช็ค Tax ID"
  },
  {
    title: "PO/Receipt Match",
    desc: "เทียบ PO และเช็ค duplicate"
  },
  {
    title: "Approval Routing",
    desc: "ส่ง Manager → Finance → Owner"
  },
  {
    title: "Payment Suggestion",
    desc: "คำนวณ net payable + ตั้ง schedule จ่าย"
  },
  {
    title: "e-Tax/e-WHT Ready",
    desc: "เตรียมไฟล์ส่ง e-Tax และรายงาน VAT"
  }
];

const sampleExtract = {
  vendor: "บริษัท สยามโฮมมาร์ท จำกัด",
  taxId: "0105551234567",
  invoiceNo: "VT-24017",
  issueDate: "10 ม.ค. 2026",
  dueDate: "25 ม.ค. 2026",
  amount: 128000,
  vatRate: 7,
  whtRate: 3,
  whtAmount: 3600,
  netPayable: 124400,
  confidence: 98
};

const formatBaht = (value: number) =>
  value.toLocaleString("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 0
  });

export default function MockFlow() {
  const [previewUrl, setPreviewUrl] = useState<string>(
    "/sample-invoice.pdf"
  );
  const [tempUrl, setTempUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("sample-invoice.pdf");
  const [fileMeta, setFileMeta] = useState<string>("ไฟล์ตัวอย่างในระบบ");
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  const hasFile = Boolean(previewUrl);

  useEffect(() => {
    return () => {
      if (tempUrl) URL.revokeObjectURL(tempUrl);
    };
  }, [tempUrl]);

  useEffect(() => {
    if (!isRunning) return;
    if (currentStep >= steps.length) {
      setIsRunning(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setCurrentStep((prev) => prev + 1);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [currentStep, isRunning]);

  const handleFile = (file: File) => {
    const url = URL.createObjectURL(file);
    setTempUrl(url);
    setPreviewUrl(url);
    setFileName(file.name);
    setFileMeta(`${(file.size / 1024).toFixed(0)} KB · ${file.type || "PDF"}`);
    setCurrentStep(1);
    setIsRunning(true);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    handleFile(file);
  };

  const useSample = () => {
    setTempUrl(null);
    setPreviewUrl("/sample-invoice.pdf");
    setFileName("sample-invoice.pdf");
    setFileMeta("ไฟล์ตัวอย่างในระบบ");
    setCurrentStep(1);
    setIsRunning(true);
  };

  const restartFlow = () => {
    if (!hasFile) return;
    setCurrentStep(1);
    setIsRunning(true);
  };

  const extraction = useMemo(() => sampleExtract, []);

  const baseAmount = extraction.amount / (1 + extraction.vatRate / 100);
  const vatAmount = extraction.amount - baseAmount;

  return (
    <div className="flow-shell">
      <div className="flow-card">
        <div className="flow-header">
          <div>
            <div className="pill">Mock Flow</div>
            <h3 style={{ margin: "10px 0 4px" }}>
              อัปโหลดไฟล์แล้วไหลครบโฟล
            </h3>
            <p style={{ margin: 0, color: "#6b6b73" }}>
              แสดงขั้นตอน OCR → Validation → Approval → Payment แบบจำลอง
            </p>
          </div>
          <div className="flow-actions">
            <label className="button secondary file-label">
              เลือกไฟล์ PDF
              <input
                type="file"
                accept="application/pdf"
                onChange={handleFileChange}
              />
            </label>
            <button className="button secondary" onClick={useSample}>
              ใช้ไฟล์ตัวอย่าง
            </button>
            <button className="button primary" onClick={restartFlow}>
              Run Mock Flow
            </button>
          </div>
        </div>

        <div className="flow-meta">
          <strong>{fileName}</strong>
          <span>{fileMeta}</span>
        </div>

        <div className="flow-steps">
          {steps.map((step, index) => {
            const status =
              index < currentStep
                ? "done"
                : index === currentStep
                ? "active"
                : "pending";
            return (
              <div key={step.title} className={`flow-step ${status}`}>
                <div>
                  <strong>{step.title}</strong>
                  <div>{step.desc}</div>
                </div>
                <span className="flow-status">
                  {status === "done"
                    ? "สำเร็จ"
                    : status === "active"
                    ? "กำลังทำงาน"
                    : "รอคิว"}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flow-card highlight">
          <div className="flow-grid">
            <div>
              <div className="detail-row">
                <span>Vendor</span>
                <strong>{extraction.vendor}</strong>
              </div>
              <div className="detail-row">
                <span>Tax ID</span>
                <strong>{extraction.taxId}</strong>
              </div>
              <div className="detail-row">
                <span>Invoice No.</span>
                <strong>{extraction.invoiceNo}</strong>
              </div>
              <div className="detail-row">
                <span>Issue date</span>
                <strong>{extraction.issueDate}</strong>
              </div>
              <div className="detail-row">
                <span>Due date</span>
                <strong>{extraction.dueDate}</strong>
              </div>
            </div>
            <div>
              <div className="detail-row">
                <span>ยอดก่อนภาษี</span>
                <strong>{formatBaht(Math.round(baseAmount))}</strong>
              </div>
              <div className="detail-row">
                <span>VAT {extraction.vatRate}%</span>
                <strong>{formatBaht(Math.round(vatAmount))}</strong>
              </div>
              <div className="detail-row">
                <span>WHT {extraction.whtRate}%</span>
                <strong>-{formatBaht(extraction.whtAmount)}</strong>
              </div>
              <div className="detail-row">
                <span>Net payable</span>
                <strong>{formatBaht(extraction.netPayable)}</strong>
              </div>
              <div className="detail-row">
                <span>AI confidence</span>
                <strong>{extraction.confidence}%</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="preview-pane">
        <div className="preview-head">
          <span className="tag">PDF Preview</span>
          <span style={{ color: "#6b6b73", fontSize: "13px" }}>
            คลิกใบกำกับเพื่อซูมและดูรายละเอียด
          </span>
        </div>
        {previewUrl ? (
          <iframe
            className="preview-frame"
            src={previewUrl}
            title="Invoice preview"
          />
        ) : (
          <div className="preview-empty">อัปโหลดไฟล์ PDF เพื่อแสดงผล</div>
        )}
      </div>
    </div>
  );
}
