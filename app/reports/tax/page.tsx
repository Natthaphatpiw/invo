import Link from "next/link";
import TaxReport from "@/components/TaxReport";

export default function TaxReportPage() {
  return (
    <main className="dashboard-shell">
      <nav className="simple-nav">
        <Link className="button secondary" href="/dashboard">
          กลับ Dashboard
        </Link>
      </nav>
      <TaxReport />
    </main>
  );
}
