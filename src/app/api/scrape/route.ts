import { NextResponse } from "next/server";
import { runProductScrape } from "@/lib/scrapers";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: string };
    const result = await runProductScrape(body.url ?? "");

    if (result.error || !result.data) {
      return NextResponse.json(
        { error: result.error || "Não foi possível processar o link." },
        { status: result.status }
      );
    }

    return NextResponse.json(result.data);
  } catch {
    return NextResponse.json(
      { error: "Não foi possível processar a requisição." },
      { status: 400 }
    );
  }
}
