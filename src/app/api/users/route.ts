import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { serverDb } from "@/lib/db";
import type { CategoryType, StoreType } from "@/lib/types";

export async function POST(request: Request) {
  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      action?: "ensure" | "preferences";
      preferredCategories?: CategoryType[];
      preferredStores?: StoreType[];
    };

    if (body.action === "preferences") {
      await serverDb.ensureUser({
        email,
        name: session.user?.name,
        image: session.user?.image,
      });

      const updated = await serverDb.updateUserPreferences(email, {
        preferredCategories: Array.isArray(body.preferredCategories)
          ? body.preferredCategories
          : [],
        preferredStores: Array.isArray(body.preferredStores)
          ? body.preferredStores
          : [],
      });

      return NextResponse.json({ profile: updated });
    }

    const result = await serverDb.ensureUser({
      email,
      name: session.user?.name,
      image: session.user?.image,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Não foi possível sincronizar o perfil." },
      { status: 400 }
    );
  }
}
