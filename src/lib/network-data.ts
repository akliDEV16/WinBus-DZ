/**
 * Réseau de démonstration de Tizi Ouzou (arrêts et lignes).
 * ⚠️ Lignes de démonstration : les tracés, fréquences et horaires sont illustratifs.
 * L'administrateur peut ajouter des arrêts et modifier les lignes depuis son espace.
 */
export type StopSeed = { id: string; fr: string; en: string; ar: string; lat: number; lng: number };
export type LineSeed = {
  id: string;
  code: string;
  name: string;
  color: string;
  stopIds: string[];
  headwayMin: number;
  speedKmh: number;
  firstDeparture: number;
  lastDeparture: number;
};

export const CITY_CENTER = { lat: 36.7118, lng: 4.0459 };

export const STOP_SEEDS: StopSeed[] = [
  { id: "bouhinoun", fr: "Gare multimodale Bouhinoun", en: "Bouhinoun Multimodal Station", ar: "المحطة المتعددة الأنماط بوهينون", lat: 36.7037, lng: 4.079 },
  { id: "oued-aissi", fr: "Campus Oued Aïssi (UMMTO)", en: "Oued Aissi Campus (UMMTO)", ar: "القطب الجامعي واد عيسي", lat: 36.7085, lng: 4.1045 },
  { id: "2000-logements", fr: "Cité 2000 Logements", en: "2000 Housing Estate", ar: "حي 2000 مسكن", lat: 36.7066, lng: 4.06 },
  { id: "hasnaoua", fr: "Campus Hasnaoua (UMMTO)", en: "Hasnaoua Campus (UMMTO)", ar: "القطب الجامعي حسناوة", lat: 36.7005, lng: 4.0565 },
  { id: "nouvelle-ville", fr: "Nouvelle-Ville", en: "New Town", ar: "المدينة الجديدة", lat: 36.704, lng: 4.049 },
  { id: "stade", fr: "Stade du 1er-Novembre", en: "1st November Stadium", ar: "ملعب أول نوفمبر", lat: 36.7085, lng: 4.045 },
  { id: "centre", fr: "Centre-ville (Mairie)", en: "Downtown (Town Hall)", ar: "وسط المدينة (البلدية)", lat: 36.7128, lng: 4.0468 },
  { id: "chu", fr: "CHU Nedir Mohamed", en: "Nedir Mohamed University Hospital", ar: "المستشفى الجامعي نذير محمد", lat: 36.7158, lng: 4.0492 },
  { id: "haute-ville", fr: "Haute-Ville", en: "Upper Town", ar: "المدينة العليا", lat: 36.7182, lng: 4.0528 },
  { id: "redjaouna", fr: "Redjaouna", en: "Redjaouna", ar: "رجاونة", lat: 36.7292, lng: 4.0598 },
  { id: "bastos", fr: "Bastos (Bibliothèque centrale)", en: "Bastos (Central Library)", ar: "باستوس (المكتبة المركزية)", lat: 36.7086, lng: 4.0392 },
  { id: "tala-allam", fr: "Tala Allam", en: "Tala Allam", ar: "تالة علام", lat: 36.7195, lng: 4.0302 },
  { id: "ihesnaouene", fr: "Ihesnaouene", en: "Ihesnaouene", ar: "إحسناون", lat: 36.7135, lng: 4.0155 },
  { id: "boukhalfa", fr: "Boukhalfa", en: "Boukhalfa", ar: "بوخالفة", lat: 36.7248, lng: 3.9952 },
  { id: "dbk", fr: "Draâ Ben Khedda", en: "Draa Ben Khedda", ar: "ذراع بن خدة", lat: 36.7335, lng: 3.9615 },
];

export const LINE_SEEDS: LineSeed[] = [
  {
    id: "l1",
    code: "1",
    name: "Bouhinoun ↔ Draâ Ben Khedda",
    color: "#2563eb",
    stopIds: ["bouhinoun", "2000-logements", "nouvelle-ville", "stade", "centre", "bastos", "tala-allam", "ihesnaouene", "boukhalfa", "dbk"],
    headwayMin: 12,
    speedKmh: 22,
    firstDeparture: 5 * 60 + 30,
    lastDeparture: 22 * 60 + 30,
  },
  {
    id: "u",
    code: "U",
    name: "Oued Aïssi ↔ Bastos (universitaire)",
    color: "#16a34a",
    stopIds: ["oued-aissi", "bouhinoun", "2000-logements", "hasnaoua", "nouvelle-ville", "bastos"],
    headwayMin: 10,
    speedKmh: 24,
    firstDeparture: 6 * 60,
    lastDeparture: 22 * 60,
  },
  {
    id: "l3",
    code: "3",
    name: "Redjaouna ↔ Hasnaoua",
    color: "#ea580c",
    stopIds: ["redjaouna", "haute-ville", "chu", "centre", "stade", "nouvelle-ville", "hasnaoua"],
    headwayMin: 15,
    speedKmh: 18,
    firstDeparture: 5 * 60 + 45,
    lastDeparture: 22 * 60,
  },
  {
    id: "l4",
    code: "4",
    name: "Bouhinoun ↔ Tala Allam (via CHU)",
    color: "#9333ea",
    stopIds: ["bouhinoun", "2000-logements", "haute-ville", "chu", "centre", "tala-allam"],
    headwayMin: 20,
    speedKmh: 20,
    firstDeparture: 6 * 60,
    lastDeparture: 21 * 60 + 30,
  },
];
