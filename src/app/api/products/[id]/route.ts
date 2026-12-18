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

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const product = await serverDb.getProductById(decodeURIComponent(id));
  if (!product) {
    return NextResponse.json(
      { error: "Produto não encontrado." },
      { status: 404 }
    );
  }
  return NextResponse.json({ product });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const decodedId = decodeURIComponent(id);

  try {
    const body = (await request.json()) as Partial<ProductInput> & {
      action?: string;
    };

    if (body.action === "click") {
      const updated = await serverDb.incrementClick(decodedId);
      if (!updated) {
        return NextResponse.json(
          { error: "Produto não encontrado." },
          { status: 404 }
        );
      }
      return NextResponse.json({ product: updated });
    }

    if (!(await isAdminSession())) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    const { action: _ignored, ...patch } = body;
    const updated = await serverDb.updateProduct(decodedId, patch);
    if (!updated) {
      return NextResponse.json(
        { error: "Produto não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json({ product: updated });
  } catch {
    return NextResponse.json(
      { error: "Requisição inválida." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminSession())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await serverDb.deleteProduct(decodeURIComponent(id));
  if (!deleted) {
    return NextResponse.json(
      { error: "Produto não encontrado." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true });
}
