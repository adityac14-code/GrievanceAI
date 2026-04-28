import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
// Static import so leaflet.heat patches L BEFORE any component code runs
import 'leaflet.heat';

interface LeafletHeatmapProps {
  points: { lat: number; lng: number }[];
}

export default function LeafletHeatmap({ points }: LeafletHeatmapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const heatRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);

  // ── Init the Leaflet map once ─────────────────────────────────
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Cleanup any stale Leaflet instance on this DOM node (StrictMode / HMR)
    if ((el as any)._leaflet_id) {
      (el as any)._leaflet_id = null;
    }
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(el, {
      center: [20.5937, 78.9629],
      zoom: 5,
      preferCanvas: true,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    mapRef.current = map;

    // Force Leaflet to re-read the container dimensions
    // (critical when the map is inside a conditionally-rendered tab)
    const t = setTimeout(() => map.invalidateSize({ animate: false }), 200);

    setMapReady(true);

    return () => {
      clearTimeout(t);
      setMapReady(false);
      heatRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // ── Add / update heat layer whenever map is ready or points change ──
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    // Remove previous heat layer
    if (heatRef.current) {
      try { map.removeLayer(heatRef.current); } catch (_) {/* ignore */}
      heatRef.current = null;
    }

    if (points.length === 0) return;

    // L.heatLayer is added by the static `import 'leaflet.heat'` above
    heatRef.current = (L as any).heatLayer(
      points.map(p => [p.lat, p.lng, 1.0]),
      {
        radius: 50,
        blur: 35,
        maxZoom: 12,
        max: 1.0,
        gradient: {
          0.2: '#6366f1',
          0.4: '#818cf8',
          0.6: '#f59e0b',
          0.8: '#ef4444',
          1.0: '#b91c1c',
        },
      }
    ).addTo(map);

    // Auto-zoom to fit all the plotted points
    const bounds = L.latLngBounds(points.map(p => L.latLng(p.lat, p.lng)));
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 8 });

  }, [points, mapReady]);

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '100%', minHeight: '500px' }}
    />
  );
}
