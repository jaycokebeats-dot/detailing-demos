import type { Metadata } from "next";
import Landing from "@/components/Landing";
import { BLACK_LINE } from "@/data/black-line";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function Home() {
  return (
    <Landing biz={BLACK_LINE} />
  );
}
