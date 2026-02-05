import Link from "next/link";
import DashboardClient from "@/components/DashboardClient";

export default function DashboardPage() {
  return (
    <main className="dashboard-shell">
      <nav className="simple-nav">
        <Link className="button secondary" href="/">
          กลับหน้าอัปโหลด
        </Link>
      </nav>
      <DashboardClient />
    </main>
  );
}
