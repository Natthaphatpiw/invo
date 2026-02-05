import Link from "next/link";
import ETaxPreview from "@/components/ETaxPreview";

export default function ETaxPage() {
  return (
    <main className="dashboard-shell">
      <nav className="simple-nav">
        <Link className="button secondary" href="/dashboard">
          กลับ Dashboard
        </Link>
      </nav>
      <ETaxPreview />
    </main>
  );
}
