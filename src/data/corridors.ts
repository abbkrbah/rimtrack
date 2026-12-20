// src/data/corridors.ts — Corridors de transport interurbain en Mauritanie.
// Les wilayas référencées correspondent aux codes de geoCatalog.ts.

import type { Corridor } from '@/types';

export const CORRIDORS: Corridor[] = [
  {
    id: 'nkc-ndb',
    name: 'Nouakchott — Nouadhibou (Route du Littoral)',
    wilayas: ['NKC', 'INN', 'DKN'],
    distanceKm: 470,
    durationHours: 6,
    color: '#087A4B',
    description: 'Axe littoral stratégique reliant la capitale au port de Nouadhibou.'
  },
  {
    id: 'nkc-adr',
    name: 'Nouakchott — Atar (Route de l’Adrar)',
    wilayas: ['NKC', 'TRZ', 'BRK', 'ADR'],
    distanceKm: 440,
    durationHours: 6,
    color: '#11965B',
    description: 'Route désertique vers le plateau de l’Adrar et Chinguetti.'
  },
  {
    id: 'espoir',
    name: 'Route de l’Espoir (Nouakchott — Néma)',
    wilayas: ['NKC', 'BRK', 'ASB', 'HCH', 'HCS'],
    distanceKm: 1100,
    durationHours: 15,
    color: '#F5B400',
    description: 'Transversale historique reliant le sud-est au littoral.'
  },
  {
    id: 'nkc-kiffa',
    name: 'Nouakchott — Kiffa',
    wilayas: ['NKC', 'BRK', 'ASB'],
    distanceKm: 600,
    durationHours: 8,
    color: '#D9B77E',
    description: 'Liaison commerciale vers l’Assaba.'
  },
  {
    id: 'nkc-kaedi',
    name: 'Nouakchott — Kaédi (Vallée du fleuve)',
    wilayas: ['NKC', 'TRZ', 'BRK', 'GOR'],
    distanceKm: 430,
    durationHours: 6,
    color: '#B88A50',
    description: 'Axe agricole du sud, longeant le fleuve Sénégal.'
  },
  {
    id: 'nkc-selibaby',
    name: 'Nouakchott — Sélibaby',
    wilayas: ['NKC', 'TRZ', 'BRK', 'GOR', 'GDL'],
    distanceKm: 780,
    durationHours: 11,
    color: '#172B3D',
    description: 'Route vers le Guidimaka, zone frontalière sud.'
  },
  {
    id: 'ndb-tir',
    name: 'Nouadhibou — Zouérat (Minerai)',
    wilayas: ['DKN', 'TIR'],
    distanceKm: 670,
    durationHours: 10,
    color: '#087A4B',
    description: 'Corridor minier du fer, longeant la frontière nord.'
  },
  {
    id: 'tidjikja',
    name: 'Nouakchott — Tidjikja',
    wilayas: ['NKC', 'BRK', 'TGN'],
    distanceKm: 580,
    durationHours: 8,
    color: '#11965B',
    description: 'Accès au Tagant et aux palmeraies.'
  }
];

export const CORRIDOR_BY_ID: Record<string, Corridor> = Object.fromEntries(
  CORRIDORS.map((c) => [c.id, c])
);

export function corridorsForWilaya(code: string): Corridor[] {
  return CORRIDORS.filter((c) => c.wilayas.includes(code));
}