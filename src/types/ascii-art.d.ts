import type { DetailedHTMLProps, HTMLAttributes } from "react";

interface AsciiArtAttributes
  extends DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> {
  piece?: string;
  size?: string | number;
  speed?: string | number;
  still?: boolean | string;
  bg?: string;
  look?: string;
  chars?: string;
  mono?: boolean | string;
  contrast?: string | number;
  "dot-size"?: string | number;
  steps?: string | number;
  density?: string | number;
  all?: boolean | string;
}

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "ascii-art": AsciiArtAttributes;
    }
  }
}

export {};
