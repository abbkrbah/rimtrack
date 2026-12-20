import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MAURITANIA_CENTER, MAURITANIA_ZOOM, WILAYA_BY_CODE } from '@/data/geoCatalog';
import type { Vehicle, GeoJsonFeatureCollection } from '@/types';

interface Props {
  vehicles?: Vehicle[];
  onVehicleClick?: (v: Vehicle) => void;
}

const DEMO_VEHICLES: Vehicle[] = [
  {
    id: 'demo-1', plateNumber: '1234 AB 01', type: 'bus', status: 'active',
    position: [-15.9785, 18.0735], positionSource: 'demo',
    destination: 'Nouadhibou', lastGpsAt: new Date().toISOString(),
    createdAt: new Date().toISOString()
  },
  {
    id: 'demo-2', plateNumber: '5678 CD 02', type: 'camion', status: 'active',
    position: [-13.5, 20.5], positionSource: 'demo',
    destination: 'Atar', lastGpsAt: new Date().toISOString(),
    createdAt: new Date().toISOString()
  }
];

function pickProp(props: any, keys: string[], fallback = ''): string {
  if (!props) return fallback;
  for (const k of keys) {
    if (props[k] != null && String(props[k]).trim() !== '') return String(props[k]);
  }
  return fallback;
}

const MAURITANIA_BOUNDS: L.LatLngBoundsExpression = [
  [14.5, -17.5],
  [27.5, -4.0]
];

/** Villes disponibles dans /public/data/cities/ + coordonnées centrales. */
const CITY_GEOJSON: Record<string, { file: string; center: [number, number]; label: string }> = {
  nouakchott:  { file: 'nouakchott.geojson',  center: [-15.9785, 18.0735], label: 'Nouakchott' },
  nouadhibou:  { file: 'nouadhibou.geojson',  center: [-17.0347, 20.9425], label: 'Nouadhibou' },
  atar:        { file: 'atar.geojson',        center: [-13.3400, 20.5170], label: 'Atar' },
  zoueirat:    { file: 'zoueirat.geojson',    center: [-12.4700, 22.7400], label: 'Zouérat' },
  kiffa:       { file: 'kiffa.geojson',       center: [-11.4000, 16.6167], label: 'Kiffa' },
  kaedi:       { file: 'kaedi.geojson',       center: [-13.5000, 16.1500], label: 'Kaédi' },
  rosso:       { file: 'rosso.geojson',       center: [-15.8000, 16.5100], label: 'Rosso' },
  nema:        { file: 'nema.geojson',        center: [-7.2500, 16.6167],  label: 'Néma' },
  tidjika:     { file: 'tidjika.geojson',     center: [-11.4500, 18.5500], label: 'Tidjikja' },
  boghe:       { file: 'boghe.geojson',       center: [-14.2700, 16.5900], label: 'Boghé' },
  aleg:        { file: 'aleg.geojson',        center: [-13.9100, 17.0500], label: 'Aleg' },
  boutilmit:   { file: 'boutilmit.geojson',   center: [-12.5500, 16.9700], label: 'Boutilimit' },
  kankossa:    { file: 'kankossa.geojson',    center: [-11.4000, 15.8000], label: 'Kankossa' },
  guidimagha:  { file: 'guidimagha.geojson',  center: [-12.2000, 15.2000], label: 'Guidimaka' }
};

export default function MauritaniaMap3D({ vehicles, onVehicleClick }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const satelliteLayer = useRef<L.TileLayer | null>(null);
  const streetsLayer = useRef<L.TileLayer | null>(null);
  const cityLayer = useRef<L.LayerGroup | null>(null);
  const loadedCity = useRef<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCorridors, setShowCorridors] = useState(true);
  const [showWilayas, setShowWilayas] = useState(true);
  const [showVehicles, setShowVehicles] = useState(true);
  const [isSatellite, setIsSatellite] = useState(true);
  const [cityDetail, setCityDetail] = useState<string | null>(null);
  const [showVehiclePanel, setShowVehiclePanel] = useState(false);

  const displayedVehicles = vehicles ?? DEMO_VEHICLES;
  const isDemo = !vehicles;

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    const map = L.map(mapRef.current, {
      center: MAURITANIA_CENTER,
      zoom: MAURITANIA_ZOOM,
      minZoom: 5,
      maxZoom: 18,
      maxBounds: MAURITANIA_BOUNDS,
      maxBoundsViscosity: 1.0,
      zoomControl: true,
      attributionControl: true
    });
    mapInstance.current = map;

    // Satellite Esri
    const sat = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics',
        maxZoom: 19
      }
    );
    satelliteLayer.current = sat;

    // Plan OSM
    const streets = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
      }
    );
    streetsLayer.current = streets;

    sat.addTo(map);

    let cancelled = false;

    // ---- Wilayas + routes ----
    (async () => {
      try {
        const [wilayasRes, routesRes] = await Promise.all([
          fetch('/data/wilayas.geojson'),
          fetch('/data/routes.geojson')
        ]);
        if (!wilayasRes.ok) throw new Error('wilayas.geojson introuvable');
        if (!routesRes.ok) throw new Error('routes.geojson introuvable');

        const wilayasGeo: GeoJsonFeatureCollection = await wilayasRes.json();
        const routesGeo: GeoJsonFeatureCollection = await routesRes.json();

        if (cancelled || !mapInstance.current) return;

        const wilayaLayer = L.geoJSON(wilayasGeo as any, {
          style: (f) => {
            const props: any = f?.properties ?? {};
            const code = pickProp(props, ['code', 'CODE', 'wilaya', 'WILAYA']);
            const color = (code && WILAYA_BY_CODE[code]?.color) || '#087A4B';
            return { color, weight: 2, fillColor: color, fillOpacity: 0.12 };
          },
          onEachFeature: (feature, layer) => {
            const props: any = feature.properties ?? {};
            const name = pickProp(props, ['name', 'NAME', 'nom', 'NOM', 'libelle', 'wilaya'], 'Wilaya');
            layer.bindPopup(`<strong>${name}</strong>`);
          }
        }).addTo(map);

        const routeLayer = L.geoJSON(routesGeo as any, {
          filter: (feature) => {
            const hw = (feature?.properties as any)?.highway;
            if (hw) return ['motorway', 'trunk', 'primary'].includes(hw);
            return true;
          },
          style: () => ({ color: '#F5B400', weight: 2.5, opacity: 0.9, dashArray: '6 6' })
        }).addTo(map);

        (mapRef.current as any)._wilayaLayer = wilayaLayer;
        (mapRef.current as any)._routeLayer = routeLayer;

        // Marqueurs villes
        Object.values(WILAYA_BY_CODE).forEach((w) => {
          if (!w.center) return;
          const marker = L.circleMarker(w.center, {
            radius: 6,
            color: '#172B3D',
            fillColor: '#FAF8F2',
            fillOpacity: 1,
            weight: 2
          }).addTo(map);

          marker.bindPopup(`<strong>${w.name}</strong><br/><span style="font-size:11px">${w.nameAr ?? ''}</span>`);
          marker.on('dblclick', () => {
            map.flyTo(w.center!, 15, { duration: 1.2 });
          });
          marker.bindTooltip(w.name, {
            permanent: true,
            direction: 'right',
            offset: [8, 0],
            className: 'rim-city-label'
          });
        });

        // Légende
        const legend = new L.Control({ position: 'bottomright' });
        legend.onAdd = () => {
          const div = L.DomUtil.create('div');
          div.style.background = 'rgba(250,248,242,0.95)';
          div.style.padding = '10px 12px';
          div.style.borderRadius = '12px';
          div.style.fontSize = '11px';
          div.style.boxShadow = '0 4px 16px rgba(23,43,61,0.15)';
          div.innerHTML = `
            <div style="font-weight:700;margin-bottom:6px;color:#172B3D">Légende</div>
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px"><span style="width:10px;height:10px;background:#087A4B;border-radius:2px"></span> Wilayas</div>
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px"><span style="width:14px;height:2px;background:#F5B400"></span> Corridors</div>
            <div style="display:flex;align-items:center;gap:6px"><span style="width:10px;height:10px;background:#FAF8F2;border:2px solid #172B3D;border-radius:50%"></span> Villes</div>
          `;
          return div;
        };
        legend.addTo(map);

        setLoading(false);
      } catch (e: any) {
        if (!cancelled) {
          setError(e?.message ?? 'Erreur de chargement des données géographiques');
          setLoading(false);
        }
      }
    })();

    // ---- Chargement paresseux des bâtiments/routes de ville ----
    const loadCityLayer = async (cityKey: string) => {
      if (loadedCity.current === cityKey) return;

      if (cityLayer.current) {
        map.removeLayer(cityLayer.current);
        cityLayer.current = null;
      }
      loadedCity.current = null;

      const cfg = CITY_GEOJSON[cityKey];
      if (!cfg) return;

      try {
        const res = await fetch(`/data/cities/${cfg.file}`);
        if (!res.ok) return;
        const geo = await res.json();

        const group = L.layerGroup();

        L.geoJSON(geo as any, {
          style: (f) => {
            const p: any = f?.properties ?? {};
            const isBuilding = !!p.building;
            const isRoad = !!p.highway;
            if (isBuilding) {
              return { color: '#5a4a35', weight: 0.4, fillColor: '#D9B77E', fillOpacity: 0.75 };
            }
            if (isRoad) {
              return { color: '#FFD966', weight: 1.5, opacity: 0.9 };
            }
            return { color: '#087A4B', weight: 1, fillOpacity: 0.2 };
          },
          onEachFeature: (feature, layer) => {
            const p: any = feature.properties ?? {};
            if (p.name) layer.bindPopup(`<strong>${p.name}</strong>`);
          }
        }).addTo(group);

        group.addTo(map);
        cityLayer.current = group;
        loadedCity.current = cityKey;
        setCityDetail(cfg.label);
      } catch { /* silencieux */ }
    };

    const onZoomEnd = () => {
      const z = map.getZoom();
      if (z < 13) {
        if (cityLayer.current) {
          map.removeLayer(cityLayer.current);
          cityLayer.current = null;
          loadedCity.current = null;
          setCityDetail(null);
        }
        return;
      }
      const c = map.getCenter();
      let bestKey: string | null = null;
      let bestDist = Infinity;
      for (const [key, cfg] of Object.entries(CITY_GEOJSON)) {
        const d = map.distance(c, L.latLng(cfg.center[1], cfg.center[0]));
        if (d < bestDist && d < 50000) {
          bestDist = d;
          bestKey = key;
        }
      }
      if (bestKey) loadCityLayer(bestKey);
    };

    map.on('zoomend', onZoomEnd);

    return () => {
      cancelled = true;
      map.off('zoomend', onZoomEnd);
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  // ---- Marqueurs véhicules ----
  useEffect(() => {
    const map = mapInstance.current;
    const container = mapRef.current;
    if (!map || !container) return;

    const prev = (container as any)._vehicleMarkers as L.LayerGroup | undefined;
    if (prev) map.removeLayer(prev);
    if (!showVehicles) return;

    const group = L.layerGroup().addTo(map);
    displayedVehicles.forEach((v) => {
      if (!v.position) return;
      const isDemoMarker = v.positionSource === 'demo';
      const marker = L.circleMarker(v.position, {
        radius: 8,
        color: isDemoMarker ? '#F5B400' : '#087A4B',
        fillColor: isDemoMarker ? '#F5B400' : '#11965B',
        fillOpacity: 0.9,
        weight: 2
      }).addTo(group);

      const badge = isDemoMarker
        ? '<span style="background:#F5B400;color:#172B3D;font-size:10px;padding:1px 6px;border-radius:999px;font-weight:700">DÉMO</span>'
        : '<span style="background:#087A4B;color:#fff;font-size:10px;padding:1px 6px;border-radius:999px;font-weight:700">GPS LIVE</span>';

      marker.bindPopup(`
        <div style="min-width:180px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <strong>${v.plateNumber}</strong> ${badge}
          </div>
          <div style="font-size:12px;color:#172B3D">Type : ${v.type}</div>
          <div style="font-size:12px;color:#172B3D">Destination : ${v.destination ?? '—'}</div>
          <div style="font-size:11px;color:#666;margin-top:4px">Source : ${v.positionSource ?? 'inconnue'}</div>
        </div>
      `);
      marker.on('click', () => onVehicleClick?.(v));
    });
    (container as any)._vehicleMarkers = group;
  }, [displayedVehicles, showVehicles, onVehicleClick]);

  // ---- Toggle wilayas / corridors ----
  useEffect(() => {
    const c = mapRef.current as any;
    const map = mapInstance.current;
    if (!c || !map) return;
    if (c._wilayaLayer) {
      if (showWilayas) map.addLayer(c._wilayaLayer);
      else map.removeLayer(c._wilayaLayer);
    }
    if (c._routeLayer) {
      if (showCorridors) map.addLayer(c._routeLayer);
      else map.removeLayer(c._routeLayer);
    }
  }, [showWilayas, showCorridors]);

  // ---- Toggle satellite / plan ----
  useEffect(() => {
    const map = mapInstance.current;
    if (!map || !satelliteLayer.current || !streetsLayer.current) return;
    if (isSatellite) {
      map.removeLayer(streetsLayer.current);
      satelliteLayer.current.addTo(map);
    } else {
      map.removeLayer(satelliteLayer.current);
      streetsLayer.current.addTo(map);
    }
  }, [isSatellite]);

  return (
    <div className="relative w-full h-[78vh] md:h-[82vh] rounded-2xl overflow-hidden shadow-card">
      <div ref={mapRef} className="w-full h-full" />

      <div className="absolute top-3 left-14 z-[400] flex flex-col gap-2">
        <button
          onClick={() => setShowWilayas((v) => !v)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold shadow ${
            showWilayas ? 'bg-rim-green text-white' : 'bg-white text-rim-night'
          }`}
        >Wilayas</button>
        <button
          onClick={() => setShowCorridors((v) => !v)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold shadow ${
            showCorridors ? 'bg-rim-gold text-rim-night' : 'bg-white text-rim-night'
          }`}
        >Corridors</button>
        <button
          onClick={() => {
            setShowVehicles((v) => !v);
            setShowVehiclePanel((v) => !v);
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold shadow ${
            showVehicles ? 'bg-rim-night text-white' : 'bg-white text-rim-night'
          }`}
        >Véhicules</button>
      </div>

      <button
        onClick={() => setIsSatellite((v) => !v)}
        className="absolute top-3 right-3 z-[400] px-3 py-1.5 rounded-full bg-white text-rim-night text-xs font-bold shadow hover:bg-rim-sand/40"
      >
        {isSatellite ? '🛰 Satellite' : '🗺 Plan'}
      </button>

      {isDemo && (
        <div className="absolute top-12 right-3 z-[400] px-3 py-1.5 rounded-full bg-rim-gold text-rim-night text-xs font-bold shadow">
          Données de démonstration
        </div>
      )}

      {cityDetail && (
        <div className="absolute bottom-3 right-3 z-[400] px-3 py-1.5 rounded-full bg-rim-green text-white text-xs font-bold shadow">
          🏙 {cityDetail} — bâtiments & rues chargés
        </div>
      )}

      {showVehiclePanel && (
        <div className="absolute top-20 right-3 z-[450] w-64 max-h-[60vh] overflow-y-auto rim-card p-3">
          <div className="text-xs font-bold text-rim-night/70 uppercase mb-2">
            Véhicules ({displayedVehicles.length})
          </div>
          <ul className="space-y-2">
            {displayedVehicles.map((v) => (
              <li key={v.id} className="p-2 rounded-lg bg-rim-offWhite border border-rim-sand/40 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-mono font-bold">{v.plateNumber}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    v.positionSource === 'demo' ? 'bg-rim-gold text-rim-night' : 'bg-rim-green text-white'
                  }`}>
                    {v.positionSource === 'demo' ? 'DÉMO' : 'LIVE'}
                  </span>
                </div>
                <div className="text-rim-night/70 mt-1">{v.type} → {v.destination ?? '—'}</div>
                <button
                  onClick={() => {
                    if (v.position) mapInstance.current?.flyTo(v.position, 14, { duration: 1 });
                  }}
                  className="mt-1 text-rim-green font-semibold hover:underline"
                >
                  Centrer sur la carte →
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {loading && (
        <div className="absolute inset-0 bg-rim-offWhite/80 flex items-center justify-center z-[500]">
          <div className="text-rim-night font-semibold animate-pulseSoft">Chargement de la carte…</div>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 bg-red-50/90 flex items-center justify-center z-[500] p-4">
          <div className="rim-card p-4 max-w-sm text-center">
            <div className="text-red-700 font-bold mb-1">Erreur cartographique</div>
            <div className="text-sm text-rim-night/70">{error}</div>
            <div className="text-xs text-rim-night/50 mt-2">
              Vérifiez la présence de <code>/data/wilayas.geojson</code> et <code>/data/routes.geojson</code>.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}