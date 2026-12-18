import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { serverDb } from "@/lib/db";
import { runProductScrape } from "@/lib/scrapers";

async function isAdminSession(): Promise<boolean> {
  const session = await auth();
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const userEmail = session?.user?.email?.trim().toLowerCase();
  return Boolean(adminEmail && userEmail && userEmail === adminEmail);
}

export async function POST(request: Request) {
  if (!(await isAdminSession())) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { productId?: string; url?: string };
    const product = body.productId
      ? await serverDb.getProductById(body.productId)
      : null;

    const targetUrl = body.url?.trim() || product?.affiliateUrl;
    if (!targetUrl) {
      return NextResponse.json(
        { error: "Produto ou URL não informados." },
        { status: 400 }
      );
    }

    const scrape = await runProductScrape(targetUrl);
    if (scrape.error || !scrape.data) {
      return NextResponse.json(
        { error: scrape.error || "Falha ao consultar preço." },
        { status: scrape.status }
      );
    }

    const newPrice = scrape.data.price;
    const newOldPrice = scrape.data.oldPrice;

    if (!newPrice) {
      return NextResponse.json({
        updated: false,
        warnings: scrape.data.warnings ?? [
          "A loja bloqueou ou não retornou o preço atual para atualização automática.",
        ],
      });
    }

    if (product) {
      const updated = await serverDb.updateProduct(product.id, {
        price: newPrice,
        oldPrice: newOldPrice,
      });
      return NextResponse.json({
        updated: true,
        product: updated,
        price: newPrice,
        oldPrice: newOldPrice,
        warnings: scrape.data.warnings,
      });
    }

    return NextResponse.json({
      updated: true,
      price: newPrice,
      oldPrice: newOldPrice,
      warnings: scrape.data.warnings,
    });
  } catch {
    return NextResponse.json(
      { error: "Erro ao atualizar preço." },
      { status: 400 }
    );
  }
}
