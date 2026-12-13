import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Imagery } from "@/lib/media/imagery";
import type { SupportedLocale } from "@/types/i18n";

/**
 * A documentary photograph with its caption and licence.
 *
 * `next/image` is deliberately not used: these files are already sized and
 * converted to WebP at build-free dimensions, and the app must render them with
 * the same markup whether or not an image optimiser is available in the hosting
 * environment. Width and height are always emitted so the browser reserves space
 * and no layout shift occurs.
 */
export function EditorialImage({
  image,
  locale,
  className,
  imgClassName,
  ratio = "aspect-[4/3]",
  priority = false,
  scrim,
  caption,
  credit = true,
  overlay,
}: {
  image: Imagery;
  locale: SupportedLocale;
  className?: string;
  imgClassName?: string;
  ratio?: string;
  priority?: boolean;
  scrim?: "evergreen" | "base";
  caption?: string;
  credit?: boolean;
  overlay?: ReactNode;
}) {
  return (
    <figure className={cn("relative", className)}>
      <div className={cn("image-frame image-frame-zoom", ratio)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- sized WebP, explicit dimensions, no runtime optimiser needed */}
        <img
          src={image.src}
          alt={image.alt[locale]}
          width={image.width}
          height={image.height}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          className={cn("h-full w-full object-cover", imgClassName)}
        />
        {scrim === "evergreen" ? (
          <div aria-hidden="true" className="scrim-evergreen absolute inset-0" />
        ) : null}
        {scrim === "base" ? (
          <div aria-hidden="true" className="scrim-base absolute inset-0" />
        ) : null}
        {overlay}
      </div>
      {caption || credit ? (
        <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[11px] leading-4 text-muted-foreground">
          {caption ? <span className="max-w-[52ch]">{caption}</span> : <span />}
          {credit ? (
            <span className="font-label text-[10px] text-muted-foreground/80">
              Photo · {image.credit.author} · {image.credit.licence}
            </span>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}

/** A photograph that fills its container edge to edge, without caption chrome. */
export function BackgroundPhoto({
  image,
  className,
  priority = false,
}: {
  image: Imagery;
  className?: string;
  priority?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- decorative full-bleed layer; the section carries the copy
    <img
      src={image.src}
      alt=""
      aria-hidden="true"
      width={image.width}
      height={image.height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={cn("absolute inset-0 h-full w-full object-cover", className)}
    />
  );
}
