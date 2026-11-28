import Link from "next/link";
import { NavLinks } from "./NavLinks";

export function Cabecalho() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="shell flex items-center justify-between gap-2">
        <Link href="/" className="flex min-h-12 shrink-0 items-center rounded-lg font-serif text-xl font-bold tracking-tight lg:min-h-14 lg:text-2xl">
          my<span className="text-accent"> news</span>
        </Link>
        <NavLinks />
      </div>
    </header>
  );
}
