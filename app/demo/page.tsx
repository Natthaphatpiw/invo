import Link from "next/link";
import DemoInbox from "@/components/DemoInbox";
import MockFlow from "@/components/MockFlow";

const highlights = [
  {
    title: "Autonomous Capture",
    desc: "รับใบกำกับจากอีเมลหรือสแกนแล้วแยกข้อมูลอัตโนมัติ"
  },
  {
    title: "ไทยครบถ้วน",
    desc: "รองรับ WHT, VAT 7%, และรายงานภาษีไทยครบ"
  },
  {
    title: "Approval เร็ว",
    desc: "AI ชี้จุดผิดปกติและส่งอนุมัติทันที"
  }
];

export default function DemoPage() {
  return (
    <main>
      <div className="page">
        <nav className="nav">
          <div className="brand">
            <div className="brand-mark">VT</div>
            <div>
              <div>VicThai AI</div>
              <div style={{ fontSize: "12px", color: "#6b6b73" }}>
                Live Demo Console
              </div>
            </div>
          </div>
          <div className="hero-actions">
            <Link className="button secondary" href="/">
              กลับหน้าแรก
            </Link>
            <button className="button primary">ขอเดโมจริง</button>
          </div>
        </nav>

        <section className="reveal" style={{ "--delay": "40ms" } as React.CSSProperties}>
          <h1 className="section-title">VicThai AI · Demo Workspace</h1>
          <p className="section-sub">
            หน้านี้ออกแบบไว้สำหรับ pitch เพื่อโชว์ workflow จริงของ AP automation ในไทย
          </p>
          <div className="grid three">
            {highlights.map((item) => (
              <div key={item.title} className="card">
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="reveal" style={{ "--delay": "80ms" } as React.CSSProperties}>
          <h2 className="section-title">Live Inbox Preview</h2>
          <DemoInbox />
        </section>

        <section className="reveal" style={{ "--delay": "120ms" } as React.CSSProperties}>
          <h2 className="section-title">Mock Flow (Upload → Auto Process)</h2>
          <p className="section-sub">
            อัปโหลดไฟล์ PDF แล้วระบบจะโชว์ขั้นตอนการประมวลผลครบโฟลแบบจำลอง
          </p>
          <MockFlow />
        </section>

        <section className="reveal" style={{ "--delay": "160ms" } as React.CSSProperties}>
          <h2 className="section-title">การใช้ใน pitch</h2>
          <div className="grid two">
            <div className="card">
              <h3>ก่อนเริ่ม demo</h3>
              <p>
                เตรียมอินวอยซ์ตัวอย่าง, สคริปต์คำอธิบาย 3 นาที และ KPI ที่ต้องการโชว์
              </p>
            </div>
            <div className="card">
              <h3>ระหว่าง demo</h3>
              <p>
                เน้น no-touch rate, ความถูกต้องของ WHT/VAT และความง่ายในการ approve
              </p>
            </div>
          </div>
        </section>

        <footer className="footer">
          <span>Demo build · v0.1</span>
          <span>พร้อมนำไป pitch ต่อได้ทันที</span>
        </footer>
      </div>
    </main>
  );
}
