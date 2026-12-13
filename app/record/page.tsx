import type { Metadata } from "next";
import { RecordScreen } from "@/components/screens/record-screen";

export const metadata: Metadata = { title: "한 줄" };

export default function RecordPage() {
  return <RecordScreen />;
}
