import { NextResponse } from "next/server";
import { getOpenAIClient, OPENAI_MODEL } from "@/lib/openai";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const prompt = `เขียนอีเมลยืนยันการชำระเงินเป็นภาษาไทยแบบมืออาชีพ
ผู้รับ: ${body.vendorEmail || "supplier"}
ผู้จ่าย: ${body.payerEmail || "บริษัทผู้ซื้อ"}
เลขที่ใบแจ้งหนี้: ${body.invoiceNo || "-"}
ยอดชำระสุทธิ: ${body.netAmount || body.totalAmount || "-"} บาท
วิธีชำระ: QR Code
แนบสลิป: ${body.slipName || "ไม่มี"}

ตอบกลับเป็น JSON เท่านั้น:
{
  "subject": "...",
  "body": "..."
}`;

    const openai = getOpenAIClient();
    const response = await openai.responses.create({
      model: OPENAI_MODEL,
      input: [
        {
          role: "user",
          content: [{ type: "input_text", text: prompt }]
        }
      ]
    });

    const output = response.output_text || "";
    const match = output.match(/\{[\s\S]*\}/);
    if (!match) {
      return NextResponse.json(
        { error: "AI output could not be parsed" },
        { status: 500 }
      );
    }

    const parsed = JSON.parse(match[0]) as { subject: string; body: string };
    return NextResponse.json(parsed);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
