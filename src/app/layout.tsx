import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { siteOrigin } from '@/lib/site-url';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: 'Trimline: find out how much of your LLM bill is waste',
  description: 'Describe your LLM workload and get an instant, sourced estimate of savings from cheaper models, caching and batch pricing. Free, no login.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">
          Skip to content
        </a>
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
            <Link href="/" className="text-xl font-extrabold tracking-tight text-slate-900">Trimline</Link>
            <p className="text-sm text-slate-700">A free tool from Meterline</p>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-4xl px-4 py-8 sm:py-12">{children}</main>
        <footer className="mx-auto max-w-4xl px-4 pb-10 text-sm text-slate-600">
          Estimates use published list prices and are not quotes. Meterline is a fictional company created for an assignment.
        </footer>
      </body>
    </html>
  );
}
