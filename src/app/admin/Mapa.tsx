'use client';

import { useEffect, useRef } from 'react';
import type * as Leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';

type Pro = { id: number; nombre: string; rubro: string; telefono: string; estado_contacto: string; lat: number | null; lng: number | null };

export const COLORES: Record<string, string> = {
  'Sin contactar': '#7a8699', Contactado: '#e8760c', 'Respondió': '#1769c2', 'Entrevista coordinada': '#7b3fb5',
  'Aceptó': '#1d8a4a', 'No le interesa': '#b03a2e', 'No tiene WhatsApp': '#3d3d3d',
};

export default function Mapa({ pros, onAbrir }: { pros: Pro[]; onAbrir: (p: Pro) => void }) {
  const caja = useRef<HTMLDivElement>(null);
  const abrir = useRef(onAbrir);
  abrir.current = onAbrir;

  useEffect(() => {
    let mapa: Leaflet.Map | undefined;
    let cerrado = false;
    import('leaflet').then((L) => {
      if (cerrado || !caja.current) return;
      mapa = L.map(caja.current).setView([-33.29, -66.31], 12);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(mapa);
      for (const p of pros) {
        if (p.lat == null || p.lng == null) continue;
        // El contenido se arma con nodos: los nombres vienen de Google y no deben interpretarse como HTML.
        const globo = document.createElement('div');
        const linea = (texto: string, tag = 'div') => { const n = globo.appendChild(document.createElement(tag)); n.textContent = texto; return n; };
        linea(p.nombre, 'strong');
        linea(`${p.rubro} · ${p.estado_contacto}`);
        linea(p.telefono);
        const g = linea('Abrir en Google Maps', 'a') as HTMLAnchorElement;
        g.href = `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
        g.target = '_blank';
        g.rel = 'noopener';
        g.style.display = 'block';
        const b = linea('Ver ficha', 'button') as HTMLButtonElement;
        b.type = 'button';
        b.onclick = () => abrir.current(p);
        L.circleMarker([p.lat, p.lng], { radius: 9, color: '#fff', weight: 2, fillColor: COLORES[p.estado_contacto] ?? '#7a8699', fillOpacity: 0.95 }).bindPopup(globo).addTo(mapa);
      }
    });
    return () => { cerrado = true; mapa?.remove(); };
  }, [pros]);

  return <div ref={caja} style={{ height: '65vh', minHeight: 360, borderRadius: 12, border: '1px solid #e2e7ee', position: 'relative', zIndex: 0 }} />;
}
