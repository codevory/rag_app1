import Link from "next/link";
import { siteConfig } from "../config/site";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:px-6 lg:px-8">
        <p>
          © {getRenderedAt()} {siteConfig.name}. Built for safer NH-44 travel.
        </p>
        <div className="flex items-center gap-5">
          {siteConfig.navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}

async function getRenderedAt() {
  "use cache";
  return new Date().getFullYear();
}
