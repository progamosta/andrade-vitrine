"use client";

import * as React from "react";
import { Lock } from "lucide-react";
import { ADMIN_AUTH_ENABLED, ADMIN_PASSCODE, SITE_CONFIG } from "@/lib/config";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const SESSION_KEY = "andrade_admin_session";

function useAdminAuth() {
  const [unlocked, setUnlocked] = React.useState(!ADMIN_AUTH_ENABLED);
  const [checked, setChecked] = React.useState(!ADMIN_AUTH_ENABLED);

  React.useEffect(() => {
    if (!ADMIN_AUTH_ENABLED) return;
    const saved = window.sessionStorage.getItem(SESSION_KEY);
    if (saved === "ok") {
      setUnlocked(true);
    }
    setChecked(true);
  }, []);

  const authenticate = (passcode: string): boolean => {
    if (passcode === ADMIN_PASSCODE) {
      window.sessionStorage.setItem(SESSION_KEY, "ok");
      setUnlocked(true);
      return true;
    }
    return false;
  };

  return { unlocked, checked, authenticate };
}

export function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  const { unlocked, checked, authenticate } = useAdminAuth();
  const [passcode, setPasscode] = React.useState("");
  const [error, setError] = React.useState("");

  if (!ADMIN_AUTH_ENABLED) {
    return <>{children}</>;
  }

  if (!checked) {
    return null;
  }

  if (!unlocked) {
    const handleSubmit = (event: React.FormEvent) => {
      event.preventDefault();
      if (!authenticate(passcode)) {
        setError("Senha incorreta.");
      }
    };

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4">
        <Card className="w-full max-w-sm p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F4F4F5]">
              <Lock className="h-4 w-4 text-[#09090B]" strokeWidth={1.75} />
            </div>
            <div>
              <h1 className="text-base font-bold text-[#09090B]">
                {SITE_CONFIG.brandName} Admin
              </h1>
              <p className="text-xs text-[#71717A]">
                Digite a senha para gerenciar ofertas
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <Input
              type="password"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                setError("");
              }}
              placeholder="Senha do painel"
              autoFocus
            />
            {error ? <p className="text-xs text-red-600">{error}</p> : null}
            <Button type="submit" className="w-full">
              Entrar
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
