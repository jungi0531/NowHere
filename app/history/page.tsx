import type { Metadata } from "next";
import { HistoryScreen } from "@/components/screens/history-screen";

export const metadata: Metadata = { title: "기록" };

export default function HistoryPage() {
  return <HistoryScreen />;
}
