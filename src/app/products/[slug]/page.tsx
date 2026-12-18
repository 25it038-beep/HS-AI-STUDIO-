import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { products, getProduct } from "@/data/products";
import { ProductDetailView } from "@/components/product-detail-view";

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return { title: "Product not found" };

  if (product.id === "neuro") {
    const neuroDescription =
      "Meet NEURO by HS AI Solutions, an AI-powered desktop assistant designed for intelligent automation, productivity, and advanced AI-powered workflows.";
    return {
      title: "MEET NEURO — Intelligence That Powers Possibility",
      description: neuroDescription,
      keywords: [
        "NEURO",
        "NEURO by HS AI Solutions",
        "AI desktop assistant",
        "floating notch assistant",
        "NVIDIA NIM",
        "Playwright browser automation",
        "Windows CUA automation",
        "Whisper STT",
        "Kokoro TTS",
      ],
      openGraph: {
        title: "MEET NEURO by HS AI Solutions — Intelligence That Powers Possibility",
        description: neuroDescription,
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: "MEET NEURO by HS AI Solutions",
        description: neuroDescription,
      },
    };
  }

  return {
    title: `${product.name} — ${product.tagline}`,
    description: product.description,
    openGraph: {
      title: `${product.name} — ${product.tagline}`,
      description: product.description,
      type: "website",
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  return <ProductDetailView product={product} />;
}
