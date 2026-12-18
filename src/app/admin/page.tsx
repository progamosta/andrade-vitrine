import { AdminAuthGuard } from "@/components/admin-auth-guard";
import { AdminClient } from "@/components/admin-client";

export default function AdminPage() {
  return (
    <AdminAuthGuard>
      <AdminClient />
    </AdminAuthGuard>
  );
}
