import Link from 'next/link';

export default function Footer() {
  return (
    <footer role="contentinfo" className="mt-auto border-t border-outline-variant bg-surface-container-lowest px-container-padding py-6 flex flex-col md:flex-row justify-between items-center gap-4">
      <div className="flex items-center gap-2">
        <span className="text-headline-sm font-headline-sm font-bold text-secondary">
          CTV <span className="text-primary">ARCHIVE</span>
        </span>
        <span className="text-body-sm text-on-surface-variant ml-4">© {new Date().getFullYear()} All rights reserved.</span>
      </div>
      <nav aria-label="Footer navigation">
        <ul className="flex gap-6">
          <li>
            <Link href="/privacy" className="text-label-caps font-label-caps text-on-surface-variant hover:text-primary transition-colors">
              Privacy
            </Link>
          </li>
          <li>
            <Link href="/terms" className="text-label-caps font-label-caps text-on-surface-variant hover:text-primary transition-colors">
              Terms
            </Link>
          </li>
          <li>
            <Link href="/contact" className="text-label-caps font-label-caps text-on-surface-variant hover:text-primary transition-colors">
              Contact
            </Link>
          </li>
        </ul>
      </nav>
    </footer>
  );
}
