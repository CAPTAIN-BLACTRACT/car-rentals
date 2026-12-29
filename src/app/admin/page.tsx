import { AdminConsole } from "@/components/AdminConsole";

export const dynamic = "force-dynamic";

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <AdminConsole />
    </div>
  );
}
