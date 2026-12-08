/**
 * Données géographiques officielles de départ (modifiables par l'administrateur) :
 * - les 58 wilayas d'Algérie (code, nom français, nom arabe) ;
 * - les 21 daïras et 67 communes de la wilaya de Tizi Ouzou (découpage administratif).
 * Les autres wilayas sont représentées par leur chef-lieu ; l'admin peut ajouter daïras et communes.
 */
export const WILAYAS: { code: number; fr: string; ar: string }[] = [
  { code: 1, fr: "Adrar", ar: "أدرار" },
  { code: 2, fr: "Chlef", ar: "الشلف" },
  { code: 3, fr: "Laghouat", ar: "الأغواط" },
  { code: 4, fr: "Oum El Bouaghi", ar: "أم البواقي" },
  { code: 5, fr: "Batna", ar: "باتنة" },
  { code: 6, fr: "Béjaïa", ar: "بجاية" },
  { code: 7, fr: "Biskra", ar: "بسكرة" },
  { code: 8, fr: "Béchar", ar: "بشار" },
  { code: 9, fr: "Blida", ar: "البليدة" },
  { code: 10, fr: "Bouira", ar: "البويرة" },
  { code: 11, fr: "Tamanrasset", ar: "تمنراست" },
  { code: 12, fr: "Tébessa", ar: "تبسة" },
  { code: 13, fr: "Tlemcen", ar: "تلمسان" },
  { code: 14, fr: "Tiaret", ar: "تيارت" },
  { code: 15, fr: "Tizi Ouzou", ar: "تيزي وزو" },
  { code: 16, fr: "Alger", ar: "الجزائر" },
  { code: 17, fr: "Djelfa", ar: "الجلفة" },
  { code: 18, fr: "Jijel", ar: "جيجل" },
  { code: 19, fr: "Sétif", ar: "سطيف" },
  { code: 20, fr: "Saïda", ar: "سعيدة" },
  { code: 21, fr: "Skikda", ar: "سكيكدة" },
  { code: 22, fr: "Sidi Bel Abbès", ar: "سيدي بلعباس" },
  { code: 23, fr: "Annaba", ar: "عنابة" },
  { code: 24, fr: "Guelma", ar: "قالمة" },
  { code: 25, fr: "Constantine", ar: "قسنطينة" },
  { code: 26, fr: "Médéa", ar: "المدية" },
  { code: 27, fr: "Mostaganem", ar: "مستغانم" },
  { code: 28, fr: "M'Sila", ar: "المسيلة" },
  { code: 29, fr: "Mascara", ar: "معسكر" },
  { code: 30, fr: "Ouargla", ar: "ورقلة" },
  { code: 31, fr: "Oran", ar: "وهران" },
  { code: 32, fr: "El Bayadh", ar: "البيض" },
  { code: 33, fr: "Illizi", ar: "إليزي" },
  { code: 34, fr: "Bordj Bou Arréridj", ar: "برج بوعريريج" },
  { code: 35, fr: "Boumerdès", ar: "بومرداس" },
  { code: 36, fr: "El Tarf", ar: "الطارف" },
  { code: 37, fr: "Tindouf", ar: "تندوف" },
  { code: 38, fr: "Tissemsilt", ar: "تيسمسيلت" },
  { code: 39, fr: "El Oued", ar: "الوادي" },
  { code: 40, fr: "Khenchela", ar: "خنشلة" },
  { code: 41, fr: "Souk Ahras", ar: "سوق أهراس" },
  { code: 42, fr: "Tipaza", ar: "تيبازة" },
  { code: 43, fr: "Mila", ar: "ميلة" },
  { code: 44, fr: "Aïn Defla", ar: "عين الدفلى" },
  { code: 45, fr: "Naâma", ar: "النعامة" },
  { code: 46, fr: "Aïn Témouchent", ar: "عين تموشنت" },
  { code: 47, fr: "Ghardaïa", ar: "غرداية" },
  { code: 48, fr: "Relizane", ar: "غليزان" },
  { code: 49, fr: "Timimoun", ar: "تيميمون" },
  { code: 50, fr: "Bordj Badji Mokhtar", ar: "برج باجي مختار" },
  { code: 51, fr: "Ouled Djellal", ar: "أولاد جلال" },
  { code: 52, fr: "Béni Abbès", ar: "بني عباس" },
  { code: 53, fr: "In Salah", ar: "عين صالح" },
  { code: 54, fr: "In Guezzam", ar: "عين قزام" },
  { code: 55, fr: "Touggourt", ar: "تقرت" },
  { code: 56, fr: "Djanet", ar: "جانت" },
  { code: 57, fr: "El M'Ghair", ar: "المغير" },
  { code: 58, fr: "El Meniaa", ar: "المنيعة" },
];

/** Wilaya de Tizi Ouzou (15) : daïras et leurs communes */
export const TIZI_OUZOU_DAIRAS: { name: string; communes: string[] }[] = [
  { name: "Tizi Ouzou", communes: ["Tizi Ouzou"] },
  { name: "Aïn El Hammam", communes: ["Aïn El Hammam", "Abi Youcef", "Akbil", "Aït Yahia"] },
  { name: "Azazga", communes: ["Azazga", "Fréha", "Ifigha", "Yakouren", "Zekri"] },
  { name: "Azeffoun", communes: ["Azeffoun", "Aghribs", "Aït Chafâa", "Akerrou"] },
  { name: "Beni Douala", communes: ["Beni Douala", "Aït Mahmoud", "Beni Aïssi", "Beni Zmenzer"] },
  { name: "Beni Yenni", communes: ["Beni Yenni", "Iboudrarene", "Yatafen"] },
  { name: "Boghni", communes: ["Boghni", "Assi Youcef", "Bounouh", "Mechtras"] },
  { name: "Bouzeguène", communes: ["Bouzeguène", "Beni Zikki", "Idjeur", "Illoula Oumalou"] },
  { name: "Draâ Ben Khedda", communes: ["Draâ Ben Khedda", "Sidi Namane", "Tadmaït", "Tirmitine"] },
  { name: "Draâ El Mizan", communes: ["Draâ El Mizan", "Aïn Zaouia", "Aït Yahia Moussa", "Frikat"] },
  { name: "Iferhounène", communes: ["Iferhounène", "Illilten", "Imsouhal"] },
  { name: "Larbaâ Nath Irathen", communes: ["Larbaâ Nath Irathen", "Aït Aggouacha", "Irdjen"] },
  { name: "Maâtkas", communes: ["Maâtkas", "Souk El Thenine"] },
  { name: "Makouda", communes: ["Makouda", "Boudjima"] },
  { name: "Mekla", communes: ["Mekla", "Aït Khellili", "Souamaâ"] },
  { name: "Ouacif", communes: ["Ouacif", "Aït Boumahdi", "Aït Toudert"] },
  { name: "Ouadhia", communes: ["Ouadhia", "Agouni Gueghrane", "Aït Bouaddou", "Tizi N'Tleta"] },
  { name: "Ouaguenoun", communes: ["Ouaguenoun", "Aït Aïssa Mimoun", "Timizart"] },
  { name: "Tigzirt", communes: ["Tigzirt", "Iflissen", "Mizrana"] },
  { name: "Tizi Gheniff", communes: ["Tizi Gheniff", "M'Kira"] },
  { name: "Tizi Rached", communes: ["Tizi Rached", "Aït Oumalou"] },
];

/**
 * Trajets de démonstration (tarifs, durées et horaires indicatifs, modifiables par l'admin).
 * origin / dest : noms de communes ; destWilaya : code de la wilaya d'arrivée.
 */
export const ROUTE_SEEDS: {
  code: string;
  kind: "local" | "interwilaya";
  origin: string;
  dest: string;
  destWilaya: number;
  via: string[];
  price: number;
  duration: number;
  seats: number;
  departures: string[];
}[] = [
  { code: "TO-AZG", kind: "local", origin: "Tizi Ouzou", dest: "Azazga", destWilaya: 15, via: ["Tizi Rached", "Fréha"], price: 120, duration: 55, seats: 30, departures: ["06:30", "08:00", "10:00", "12:30", "15:00", "17:30"] },
  { code: "TO-DEM", kind: "local", origin: "Tizi Ouzou", dest: "Draâ El Mizan", destWilaya: 15, via: ["Tizi Gheniff"], price: 130, duration: 60, seats: 30, departures: ["07:00", "09:30", "12:00", "16:00"] },
  { code: "TO-LNI", kind: "local", origin: "Tizi Ouzou", dest: "Larbaâ Nath Irathen", destWilaya: 15, via: ["Irdjen"], price: 80, duration: 40, seats: 25, departures: ["06:45", "08:15", "11:00", "14:00", "17:00"] },
  { code: "TO-TGZ", kind: "local", origin: "Tizi Ouzou", dest: "Tigzirt", destWilaya: 15, via: ["Makouda", "Ouaguenoun"], price: 140, duration: 65, seats: 30, departures: ["07:30", "10:30", "14:30"] },
  { code: "TO-BGH", kind: "local", origin: "Tizi Ouzou", dest: "Boghni", destWilaya: 15, via: ["Mechtras"], price: 110, duration: 50, seats: 30, departures: ["07:15", "11:15", "15:15"] },
  { code: "TO-AEH", kind: "local", origin: "Tizi Ouzou", dest: "Aïn El Hammam", destWilaya: 15, via: ["Larbaâ Nath Irathen"], price: 150, duration: 75, seats: 25, departures: ["07:00", "13:00"] },
  { code: "TO-ALG", kind: "interwilaya", origin: "Tizi Ouzou", dest: "Alger", destWilaya: 16, via: ["Draâ Ben Khedda", "Boumerdès"], price: 450, duration: 120, seats: 45, departures: ["05:30", "07:00", "09:00", "12:00", "15:00", "18:00"] },
  { code: "TO-BJA", kind: "interwilaya", origin: "Tizi Ouzou", dest: "Béjaïa", destWilaya: 6, via: ["Azazga"], price: 600, duration: 180, seats: 45, departures: ["06:00", "10:00", "14:00"] },
  { code: "TO-BOU", kind: "interwilaya", origin: "Tizi Ouzou", dest: "Bouira", destWilaya: 10, via: ["Draâ El Mizan"], price: 400, duration: 110, seats: 45, departures: ["07:30", "13:30"] },
  { code: "TO-BMD", kind: "interwilaya", origin: "Tizi Ouzou", dest: "Boumerdès", destWilaya: 35, via: ["Draâ Ben Khedda"], price: 300, duration: 75, seats: 45, departures: ["06:45", "11:45", "16:45"] },
  { code: "TO-SET", kind: "interwilaya", origin: "Tizi Ouzou", dest: "Sétif", destWilaya: 19, via: ["Bouira", "Bordj Bou Arréridj"], price: 1100, duration: 270, seats: 45, departures: ["06:00", "12:00"] },
  { code: "TO-CST", kind: "interwilaya", origin: "Tizi Ouzou", dest: "Constantine", destWilaya: 25, via: ["Bouira", "Sétif"], price: 1500, duration: 390, seats: 45, departures: ["05:30", "21:00"] },
  { code: "TO-ORN", kind: "interwilaya", origin: "Tizi Ouzou", dest: "Oran", destWilaya: 31, via: ["Alger", "Chlef"], price: 1900, duration: 540, seats: 45, departures: ["06:00", "20:30"] },
  { code: "AZG-ALG", kind: "interwilaya", origin: "Azazga", dest: "Alger", destWilaya: 16, via: ["Tizi Ouzou"], price: 550, duration: 165, seats: 45, departures: ["06:15", "13:15"] },
  { code: "DEM-ALG", kind: "interwilaya", origin: "Draâ El Mizan", dest: "Alger", destWilaya: 16, via: ["Tizi Gheniff"], price: 500, duration: 150, seats: 45, departures: ["06:30", "14:00"] },
];
