import { Suspense } from "react";
import { ProductDetailClient } from "@/components/product-detail-client";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

async function ProductPageContent({ params }: ProductPageProps) {
  const { id } = await params;
  return <ProductDetailClient productId={decodeURIComponent(id)} />;
}

export default function ProductPage(props: ProductPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F5F5] text-xs text-[#71717A]">
          Carregando oferta...
        </div>
      }
    >
      <ProductPageContent params={props.params} />
    </Suspense>
  );
}
