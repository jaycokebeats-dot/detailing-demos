import type { Metadata } from "next";
import Landing from "@/components/Landing";
import { BLACK_LINE } from "@/data/black-line";

export const metadata: Metadata = {
  alternates: {
    canonical: "https://detailing-demos-three.vercel.app",
  },
};

export default function Home() {
  return (
    <Landing biz={BLACK_LINE} />
  );
}
