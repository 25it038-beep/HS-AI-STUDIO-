import Link from "next/link";
import type { ProductDetail } from "@/data/products";
import { getProductDisplayStatus, getProductPrimaryCategory } from "@/data/company";
import { PreviewRenderer } from "@/components/previews/PreviewRenderer";
import { ArrowUpRight } from "@/components/ui/icons";

interface ProductCardProps {
  product: ProductDetail;
  compact?: boolean;
}

const STATUS_DOT_COLOR: Record<string, string> = {
  Live: "bg-emerald-400",
  Beta: "bg-blue-400",
  Experimental: "bg-violet-400",
  "In Development": "bg-amber-400",
};

export function ProductCard({ product, compact = false }: ProductCardProps) {
  const statusLabel = getProductDisplayStatus(product);
  const categoryLabel = getProductPrimaryCategory(product.id);
  const dotColor = STATUS_DOT_COLOR[statusLabel] ?? "bg-white/50";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0d12] transition-colors duration-300 hover:border-white/20">
      <Link
        href={`/products/${product.id}`}
        className="relative block overflow-hidden border-b border-white/[0.07] bg-[#07090d]"
        tabIndex={-1}
        aria-hidden="true"
      >
        <div className="aspect-[16/10] w-full overflow-hidden">
          <div className="h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.03]">
            <PreviewRenderer preview={product.preview} className="h-full w-full" />
          </div>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono text-white/50">
          <span className="uppercase tracking-[0.12em]">{categoryLabel}</span>
          <span className="inline-flex items-center gap-1.5 text-white/65">
            <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
            <span>{statusLabel}</span>
          </span>
        </div>

        <h3 className="mt-3 font-display text-xl font-semibold tracking-tight text-white">
          <Link
            href={`/products/${product.id}`}
            className="transition-colors hover:text-blue-300"
          >
            {product.name}
          </Link>
        </h3>

        <p
          className={`mt-2.5 flex-1 text-sm leading-relaxed text-white/62 ${
            compact ? "line-clamp-3" : "line-clamp-4"
          }`}
        >
          {product.description}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
          <Link
            href={`/products/${product.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white transition-colors hover:text-blue-300"
          >
            <span>Explore Product</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>

          {product.url && !product.command ? (
            <a
              href={product.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-white/45 transition-colors hover:text-white/80"
            >
              Live App
            </a>
          ) : product.command ? (
            <span className="font-mono text-[11px] text-white/40">CLI</span>
          ) : product.downloadUrl ? (
            <span className="font-mono text-[11px] text-white/40">
              {product.collaboratorOnly ? "Collaborator Build" : "Installer"}
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
