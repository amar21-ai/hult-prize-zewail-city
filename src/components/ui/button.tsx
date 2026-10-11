import NextLink from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "dark" | "danger" | "quiet";

const variants: Record<Variant, string> = {
  primary: "bg-magenta text-white",
  secondary: "bg-white text-ink",
  dark: "bg-indigo text-white",
  danger: "bg-white text-magenta",
  quiet: "bg-lavender text-ink",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`btn ${variants[variant]} ${className}`} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof NextLink> & { variant?: Variant }) {
  return <NextLink className={`btn ${variants[variant]} ${className}`} {...props} />;
}
