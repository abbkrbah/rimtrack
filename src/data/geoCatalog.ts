// src/data/geoCatalog.ts — Catalogue des wilayas mauritaniennes.
// ⚠️ Aucune géométrie inventée : les polygones viennent de /data/wilayas.geojson.
// Les `center` ci-dessous sont des points d'ancrage approximatifs pour centrer la carte.

import type { Wilaya } from '@/types';

export const WILAYAS: Wilaya[] = [
  { code: 'NKC', name: 'Nouakchott', nameAr: 'نواكشوط', region: 'Littoral', center: [-15.9785, 18.0735], color: '#087A4B' },
  { code: 'DKN', name: 'Dakhlet Nouadhibou', nameAr: 'داخلت نواذيبو', region: 'Nord', center: [-17.0347, 20.9425], color: '#11965B' },
  { code: 'INN', name: 'Inchiri', nameAr: 'إينشيري', region: 'Nord', center: [-15.0, 19.6], color: '#11965B' },
  { code: 'TRZ', name: 'Trarza', nameAr: 'ترارزة', region: 'Sud-Ouest', center: [-15.8, 17.2], color: '#F5B400' },
  { code: 'BRK', name: 'Brakna', nameAr: 'براكنة', region: 'Sud', center: [-14.3, 16.6], color: '#F5B400' },
  { code: 'GOR', name: 'Gorgol', nameAr: 'غورغول', region: 'Sud', center: [-13.0, 16.0], color: '#F5B400' },
  { code: 'GDL', name: 'Guidimaka', nameAr: 'غيديماغا', region: 'Sud', center: [-12.2, 15.2], color: '#F5B400' },
  { code: 'ADR', name: 'Adrar', nameAr: 'أدرار', region: 'Nord', center: [-13.5, 20.5], color: '#D9B77E' },
  { code: 'TGN', name: 'Tagant', nameAr: 'تكانت', region: 'Centre', center: [-10.5, 18.5], color: '#D9B77E' },
  { code: 'ASB', name: 'Assaba', nameAr: 'العصابة', region: 'Sud', center: [-11.5, 16.6], color: '#B88A50' },
  { code: 'HCH', name: 'Hodh El Gharbi', nameAr: 'الحوض الغربي', region: 'Est', center: [-9.5, 16.5], color: '#B88A50' },
  { code: 'HCS', name: 'Hodh Ech Chargui', nameAr: 'الحوض الشرقي', region: 'Est', center: [-7.0, 16.5], color: '#B88A50' },
  { code: 'TIR', name: 'Tiris Zemmour', nameAr: 'تيرس زمور', region: 'Nord', center: [-11.0, 23.0], color: '#172B3D' }
];

export const WILAYA_BY_CODE: Record<string, Wilaya> = Object.fromEntries(
  WILAYAS.map((w) => [w.code, w])
);

export const MAURITANIA_CENTER: [number, number] = [-11.0, 19.5];
export const MAURITANIA_ZOOM = 6;

export function findWilayaByName(name: string): Wilaya | undefined {
  const n = name.trim().toLowerCase();
  return WILAYAS.find(
    (w) => w.name.toLowerCase() === n || w.nameAr?.toLowerCase() === n || w.code.toLowerCase() === n
  );
}

export function wilayaLabel(code: string): string {
  return WILAYA_BY_CODE[code]?.name ?? code;
}