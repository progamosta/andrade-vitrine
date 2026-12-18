import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { serverDb } from "@/lib/db";
import type { ProductInput } from "@/lib/types";

async function isAdminSession(): Promise<boolean> {
  const session = await auth();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const userEmail = session?.user?.email?.trim().toLowerCase();
  return Boolean(adminEmail && userEmail && userEmail === adminEmail);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeAll = searchParams.get("all") === "1";

  if (includeAll && !(await isAdminSession())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const products = await serverDb.getProducts(includeAll);
  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  if (!(await isAdminSession())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as ProductInput;
    if (!body.title?.trim() || !body.price || !body.affiliateUrl?.trim()) {
      return NextResponse.json(
        { error: "Título, preço e link de afiliado são obrigatórios." },
        { status: 400 }
      );
    }

    const created = await serverDb.createProduct(body);
    return NextResponse.json({ product: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível salvar a oferta." },
      { status: 400 }
    );
  }
}
