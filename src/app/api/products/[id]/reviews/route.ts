import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { serverDb } from "@/lib/db";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json(
      { error: "Entre com sua conta Google para enviar uma avaliação." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const decodedId = decodeURIComponent(id);

  try {
    const body = (await request.json()) as {
      rating?: number;
      comment?: string;
      photos?: string[];
    };

    const comment = body.comment?.trim() ?? "";
    const rating = Number(body.rating);

    if (comment.length < 3) {
      return NextResponse.json(
        { error: "Escreva um comentário com pelo menos 3 caracteres." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Escolha uma nota de 1 a 5 estrelas." },
        { status: 400 }
      );
    }

    const authorName =
      session.user.name?.trim() || session.user.email.split("@")[0];

    const updated = await serverDb.addReview(decodedId, {
      author: authorName,
      rating,
      comment,
      date: "agora",
      photos: Array.isArray(body.photos) ? body.photos : undefined,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Produto não encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ product: updated }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível publicar sua avaliação." },
      { status: 400 }
    );
  }
}
