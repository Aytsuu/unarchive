import Link from "next/link"
import type { ReactNode } from "react"
import { FeatureDemoVideo } from "@/components/landing/feature-demo-video"
import { FooterWordmark } from "@/components/landing/footer-wordmark"
import { LandingFooter } from "@/components/landing/landing-footer"
import { LandingHeader } from "@/components/landing/landing-header"
import { ParticleWaveBackground } from "@/components/landing/particle-wave-background"
import { topicStyles } from "@/components/projects/topic-icon"
import { buttonVariants } from "@/components/ui/button"
import { landingAccountLinks, landingExploreHref, landingGetStartedHref, landingPublishHref, landingTopicTiles } from "@/lib/landing/links"
import { cn } from "@/lib/utils"

const features = [
  { previewFirst: false, demo: "discover", title: "Explore published projects", description: "Search across projects, topics, and institutions." },
  { previewFirst: true, demo: "publish", title: "Share your research", description: "Give your project a public home." },
  { previewFirst: false, demo: "context", title: "Tell the full story", description: "Bring your abstract, links, and demos together." },
  { previewFirst: true, demo: "collaborate", title: "Credit your contributors", description: "Keep the people behind each project visible." },
  { previewFirst: false, demo: "reference", title: "Cite published work", description: "Copy a citation and reference a preserved version." },
  { previewFirst: true, demo: "save", title: "Keep ideas close", description: "Save projects you want to return to later." },
] as const

function FeatureCard({ previewFirst, demo, title, description }: (typeof features)[number]) {
  const copy = (
    <>
      <h3 className="text-[25px] font-semibold leading-tight">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </>
  )
  return (
    <article className="flex flex-col gap-4 rounded-[24px] border border-border bg-muted px-7 py-7">
      {previewFirst ? <FeatureDemoVideo name={demo} /> : copy}
      {previewFirst ? copy : <FeatureDemoVideo name={demo} />}
    </article>
  )
}

export function LandingAccountNav({ signedIn }: { signedIn: boolean }) {
  return (
    <nav aria-label="Account" className="flex items-center gap-3 transition-[gap] duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none group-data-[compact=true]/header:gap-2.5">
      {landingAccountLinks(signedIn).map((link) => (
        <Link
          key={link.label}
          href={link.href}
          className={cn(
            buttonVariants({ variant: link.label === "Log in" ? "ghost" : "default" }),
            "transition-[min-width,border-color,background-color] duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none group-data-[compact=true]/header:h-9 group-data-[compact=true]/header:min-w-26",
            link.label === "Home" && "min-w-26",
            link.label === "Log in" && "group-data-[compact=true]/header:border-border group-data-[compact=true]/header:bg-background/80",
          )}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  )
}

// Shown in the header instead of Log in / Get Started while early-access mode is on
// (EARLY_ACCESS_MODE, the same switch as the route gate in proxy.ts).
export function LandingEarlyAccessNotice() {
  return (
    <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-primary motion-safe:animate-pulse" />
      <span className="hidden sm:inline">We&apos;re still preparing Unarchive. Opening soon.</span>
      <span className="sm:hidden">Opening soon</span>
    </p>
  )
}

export function LandingGetStarted({ signedIn }: { signedIn: boolean }) {
  return <Link href={landingGetStartedHref(signedIn)} className={buttonVariants({ size: "lg", className: "mt-5 h-11.75 px-7 text-[15px]" })}>Get Started →</Link>
}

export function LandingPage({ account, getStarted }: { account: ReactNode; getStarted: ReactNode }) {
  const explore = landingExploreHref()
  const publish = landingPublishHref()
  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-background text-foreground">
      <ParticleWaveBackground />
      <LandingHeader account={account} />

      <main className="flex-1">
        <section data-dither="1" className="mx-auto flex min-h-[calc(100svh-4.5625rem)] w-full max-w-250 flex-col items-center justify-center gap-6 px-5 py-21 text-center">
          <h1 data-dither-clear className="w-full max-w-250 text-[40px] font-semibold leading-[1.05] tracking-[-1.6px] sm:text-[75px] sm:leading-[70px] sm:tracking-[-3px]">Research deserves a<br />life beyond the archive</h1>
          <p className="max-w-[550px] text-base leading-normal text-muted-foreground sm:text-[20px]">Discover academic projects, share your work, and build on the ideas that came before you.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href={explore} className={cn(buttonVariants(), "h-auto rounded-full px-6 py-3.5 text-sm font-medium")}>Explore projects →</Link>
            <Link href={publish} className={cn(buttonVariants({ variant: "ghost" }), "h-auto rounded-full border-border bg-background px-6 py-3.5 text-sm font-medium")}>Publish your work</Link>
          </div>
        </section>

        <section data-dither="0.3" className="mx-auto max-w-320 px-5 py-21">
          <div className="text-center">
            <h2 data-dither-clear className="text-[32px] font-semibold sm:text-[38px]">Make great work easier to find</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {features.map((feature) => <FeatureCard key={feature.title} {...feature} />)}
          </div>
          <article className="mt-6 rounded-[24px] bg-primary px-8 py-12 text-primary-foreground sm:px-12.5">
            <h3 data-dither-clear className="text-[28px] font-bold leading-tight sm:text-[34px]">Every project can be a starting point</h3>
            <p className="mt-2.5 text-base text-primary-foreground/90">Find related work across universities, acknowledge its authors, and take the next question further.</p>
          </article>
        </section>

        <section id="topics" data-dither="0.2" className="mx-auto max-w-320 scroll-mt-8 px-5 pt-21 pb-32 text-center">
          <h2 data-dither-clear className="text-3xl font-bold sm:text-[36px]">Explore ideas across disciplines</h2>
          <ul className="mt-12 grid grid-cols-1 gap-4.5 sm:grid-cols-2 lg:grid-cols-4">
            {landingTopicTiles().map((tile) => (
              <li key={tile.name}>
                <Link href={tile.href} className={cn("flex min-h-18.5 items-center justify-center rounded-[18px] px-5 text-center text-lg font-medium leading-tight text-[#161616] outline-none focus-visible:ring-2 focus-visible:ring-ring", topicStyles[tile.name]?.color ?? "bg-muted text-foreground")}>
                  <span>{tile.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section data-dither="0.05" className="mx-auto w-full max-w-320 px-5 pb-16">
          <div className="rounded-[24px] bg-muted px-5 py-20 text-center">
            <h2 data-dither-clear className="text-[32px] font-bold sm:text-[42px]">Ready to share your work?</h2>
            <p className="mx-auto mt-5 max-w-175 text-[17px] text-muted-foreground">Give your project a place to be discovered.</p>
            {getStarted}
          </div>
        </section>
      </main>

      <LandingFooter />
      <FooterWordmark className="pointer-events-none m-0 block h-[0.75em] w-full overflow-hidden text-center text-[clamp(4.5rem,15vw,15rem)] leading-none font-bold text-primary/20" />
    </div>
  )
}
