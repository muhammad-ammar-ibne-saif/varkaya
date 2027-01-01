import Link from "next/link";
import { Lost } from "@/components/lost";

export default function NotFound() {
  return <Lost title="Nothing on this hanger" text="The page may have moved, or the piece is no longer available."><Link href="/products" className="btn-primary">Shop all</Link><Link href="/search" className="btn-outline">Search</Link></Lost>;
}
