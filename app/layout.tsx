import "./globals.css";
import { Noto_Sans_Thai, Sora } from "next/font/google";

const sora = Sora({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sora"
});

const noto = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-noto"
});

export const metadata = {
  title: "VicThai AI — AP Automation สำหรับธุรกิจไทย",
  description:
    "VicThai AI คือแพลตฟอร์ม AP Automation ที่เข้าใจภาษีไทย ช่วยทำงานบัญชีเจ้าหนี้แบบ no-touch, ลดความผิดพลาด และเร่ง cash flow"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" className={`${sora.variable} ${noto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
