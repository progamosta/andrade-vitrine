import { Suspense } from "react";
import Link from "next/link";
import { Lock, LogOut, ShieldAlert } from "lucide-react";
import { auth, signIn, signOut } from "@/auth";
import { AdminClient } from "@/components/admin-client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SITE_CONFIG } from "@/lib/config";

async function AdminGate() {
  const session = await auth();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const userEmail = session?.user?.email?.trim().toLowerCase();

  // Não autenticado → exige login com Google
  if (!session?.user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4">
        <Card className="w-full max-w-sm p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F4F4F5]">
              <Lock className="h-4 w-4 text-[#09090B]" strokeWidth={1.75} />
            </div>
            <div>
              <h1 className="text-base font-bold text-[#09090B]">
                {SITE_CONFIG.brandName} · Admin
              </h1>
              <p className="text-xs text-[#71717A]">
                Entre com sua conta Google autorizada
              </p>
            </div>
          </div>

          <form
            action={async () => {
              "use server";
              await signIn("google", { redirectTo: "/admin" });
            }}
          >
            <Button type="submit" className="w-full">
              Entrar com Google
            </Button>
          </form>

          <div className="mt-4 text-center">
            <Link
              href="/"
              className="text-xs text-[#71717A] hover:text-[#09090B] hover:underline"
            >
              Voltar para a vitrine
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  // Autenticado, mas ADMIN_EMAIL não configurado ou e-mail diferente
  if (!adminEmail || userEmail !== adminEmail) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4">
        <Card className="w-full max-w-md p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-600">
              <ShieldAlert className="h-5 w-5" strokeWidth={1.75} />
            </div>
            <div>
              <h1 className="text-base font-bold text-[#09090B]">
                Acesso restrito
              </h1>
              <p className="text-xs text-[#71717A]">
                {adminEmail
                  ? "Sua conta Google não tem permissão de administrador."
                  : "Variável ADMIN_EMAIL não configurada no ambiente."}
              </p>
            </div>
          </div>

          <div className="mb-5 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 py-2.5 text-xs text-[#71717A]">
            Conectado como:{" "}
            <span className="font-medium text-[#09090B]">
              {session.user.email}
            </span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <form
              className="flex-1"
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/admin" });
              }}
            >
              <Button type="submit" variant="outline" className="w-full">
                <LogOut className="h-4 w-4" strokeWidth={1.75} />
                Trocar conta
              </Button>
            </form>
            <Link
              href="/"
              className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-[#059669] px-4 text-sm font-medium text-white hover:bg-[#047857]"
            >
              Voltar à vitrine
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return <AdminClient />;
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] text-xs text-[#71717A]">
          Verificando sessão...
        </div>
      }
    >
      <AdminGate />
    </Suspense>
  );
}
