import type { Metadata } from "next";
import AdminLogin from "@/components/AdminLogin";

export const metadata: Metadata = {
  title: "Admin · Negeri Wars",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminLogin />;
}
