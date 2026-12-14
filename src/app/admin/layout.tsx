import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Tablero', robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // Datos privados: Clarity no guarda los textos de esta sección.
  return <div data-clarity-mask="true">{children}</div>;
}
