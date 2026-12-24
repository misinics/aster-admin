import type { VariantProps } from "class-variance-authority"
import { cva } from "class-variance-authority"

export { default as Badge } from "./Badge.vue"

export const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [&>svg]:size-3 [&>svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground",
        success:
          "border-transparent bg-muted text-foreground before:size-1.5 before:rounded-full before:bg-success before:content-['']",
        warning:
          "border-transparent bg-muted text-foreground before:size-1.5 before:rounded-full before:bg-warning before:content-['']",
        info:
          "border-transparent bg-muted text-foreground before:size-1.5 before:rounded-full before:bg-info before:content-['']",
        destructive:
          "border-transparent bg-muted text-foreground before:size-1.5 before:rounded-full before:bg-destructive before:content-['']",
        outline: "text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
)

export type BadgeVariants = VariantProps<typeof badgeVariants>
