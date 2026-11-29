import { Suspense } from "react"
import { HomeClient, HomePageSkeleton } from "@/components/home/home-client"

export default function HomePage() {
  return <Suspense fallback={<HomePageSkeleton />}><HomeClient /></Suspense>
}
