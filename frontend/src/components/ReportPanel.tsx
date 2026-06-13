"use client";

import jsPDF from "jspdf";
import { api } from "@/lib/api";
import { useInterviewStore } from "@/store/interview-store";
import { Card } from "./Card";

export function ReportPanel() {
  const interviewId = useInterviewStore((s) => s.interviewId);
  const feedback = useInterviewStore((s) => s.feedback);
  const setTranscript = useInterviewStore((s) => s.setTranscript);

  async function downloadReport() {
    if (!interviewId) return;
    const report = await api.report(interviewId);
    if (report.transcript) setTranscript(report.transcript);
    const doc = new jsPDF();
    let y = 18;
    const line = (text: string, x = 14) => {
      const lines = doc.splitTextToSize(text, 180);
      lines.forEach((l: string) => {
        if (y > 280) { doc.addPage(); y = 18; }
        doc.text(l, x, y); y += 7;
      });
    };
    doc.setFontSize(18); doc.text("AI Interview Report", 14, y); y += 12;
    doc.setFontSize(11);
    line(`Student: ${report.student_name}`);
    line(`Project: ${report.project_title}`);
    line(`Technologies: ${report.technologies.map((t: any) => t.name).join(", ") || "Not detected"}`);
    y += 3;
    line("Strengths:");
    report.strengths.forEach((s: string) => line(`- ${s}`, 18));
    line("Improvements:");
    report.improvements.forEach((s: string) => line(`- ${s}`, 18));
    line(`Recommendation: ${report.final_recommendation}`);
    y += 4;
    line("Transcript:");
    report.transcript?.forEach((m: any) => line(`${m.speaker}: ${m.text}`, 18));
    doc.save("ai-interview-report.pdf");
  }

  return <Card title="Feedback & Report"><div className="space-y-3"><div className="max-h-36 space-y-2 overflow-auto text-sm text-slate-300">{feedback.length === 0 ? "Feedback appears after answers." : feedback.map((f, i) => <p key={i}>• {f}</p>)}</div><button disabled={!interviewId} onClick={downloadReport} className="rounded-lg bg-orange-600 px-4 py-2 disabled:opacity-50">Download PDF Report</button></div></Card>;
}
