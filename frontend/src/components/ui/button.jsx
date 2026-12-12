import React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";

const variants = cva("btn inline-flex items-center justify-center gap-2", {
  variants: {
    variant: {
      primary: "primary",
      secondary: "secondary",
      quiet: "quiet",
      danger: "danger",
    },
  },
  defaultVariants: { variant: "secondary" },
});

export function Button({
  asChild,
  variant,
  className,
  type = "button",
  ...props
}) {
  const Component = asChild ? Slot : "button";
  return (
    <Component
      {...(!asChild && { type })}
      className={variants({ variant, className })}
      {...props}
    />
  );
}
