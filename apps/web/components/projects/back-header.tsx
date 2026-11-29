import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"

// Header shared by the account sub-pages (settings, my projects): back to home plus a title.
export function BackHeader({ title }: { title: string }) {
  return (
    <header className="flex items-center justify-between gap-3 pt-9.25 sm:px-2.5">
      <div className="flex min-w-0 items-center gap-2 sm:gap-5.25">
        <Link href="/home" aria-label="Back to home" className={buttonVariants({ variant: "secondary", size: "icon" })}>
          <span aria-hidden="true" className="relative block size-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/publish/undo-curve.svg" alt="" className="absolute left-[1.75px] top-[5.9px] dark:invert" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/publish/undo-arrow.svg" alt="" className="absolute left-[1.75px] top-[2.9px] dark:invert" />
          </span>
        </Link>
        <span className="text-xl font-medium">{title}</span>
      </div>
    </header>
  )
}
