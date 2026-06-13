"use client";
import { Card } from "./Card";
import { useInterviewStore } from "@/store/interview-store";

export function TechnologyPanel() {
  const tech = useInterviewStore((s) => s.technologies);
  return <Card title="Detected Technologies"><div className="flex flex-wrap gap-2">{tech.length === 0 ? <p className="text-sm text-slate-500">No technologies detected yet.</p> : tech.map((t) => <span key={t.name} className="rounded-full bg-emerald-500/10 px-3 py-1 text-sm text-emerald-300">✓ {t.name}</span>)}</div></Card>;
}
