// ── Busify seed data: agencies, terminals & routes across Cameroon ──
// Agency names are real Cameroonian operators; schedules/fares are demo data.
import { CITIES } from '../shared/cities.js';

export const AGENCIES = [
  {
    slug: 'general-express', name: 'General Express Voyages', short: 'GE',
    tagline: 'The Douala–Yaoundé shuttle, every hour.',
    color: '#1D5FCC', color2: '#0A2149', rating: 4.7, reviews: 2140,
    phone: '+237677000101', whatsapp: '237677000101', email: 'contact@generalexpress.cm',
    about: 'Operating the busiest corridor in Cameroon for over 20 years, General Express runs hourly VIP and Classic shuttles between Douala and Yaoundé with a modern, GPS-equipped fleet.',
    amenities: ['Air conditioning', 'USB charging', 'Free WiFi', 'Reclining seats', 'Onboard TV'],
    founded: 2003, fleet: 64, verified: true,
    refund: [
      { hours: 24, percent: 90 }, { hours: 6, percent: 70 }, { hours: 0, percent: 50 },
    ],
    luggage_policy: '2 bags free (max 20 kg total). Extra bags tagged at 500 FCFA each.',
    cities: ['Douala', 'Yaounde', 'Edea'],
    routes: [
      { from: 'Douala', to: 'Yaounde', times: ['05:30', '07:00', '08:30', '10:00', '11:30', '13:00', '14:30', '16:00', '17:30', '19:00'] },
      { from: 'Yaounde', to: 'Douala', times: ['05:30', '07:00', '08:30', '10:00', '11:30', '13:00', '14:30', '16:00', '17:30', '19:00'] },
      { from: 'Douala', to: 'Edea', times: ['07:30', '10:30', '13:30', '16:30'] },
    ],
  },
  {
    slug: 'finexs-voyages', name: 'Finexs Voyages', short: 'FX',
    tagline: 'Premium comfort on every highway.',
    color: '#0EA5E9', color2: '#123A80', rating: 4.8, reviews: 1830,
    phone: '+237655000202', whatsapp: '237655000202', email: 'hello@finexs.cm',
    about: 'Finexs Voyages is known for its premium VIP coaches, punctual departures and professional crew. Connecting the Littoral, Centre and West with first-class service.',
    amenities: ['Air conditioning', 'USB charging', 'Free WiFi', 'Extra legroom', 'Snacks', 'Onboard toilet'],
    founded: 2011, fleet: 42, verified: true,
    refund: [
      { hours: 24, percent: 95 }, { hours: 6, percent: 75 }, { hours: 0, percent: 50 },
    ],
    luggage_policy: '2 bags free (max 25 kg total). Fragile items tagged & insured on request.',
    cities: ['Douala', 'Yaounde', 'Bafoussam', 'Dschang'],
    routes: [
      { from: 'Douala', to: 'Yaounde', times: ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00'] },
      { from: 'Yaounde', to: 'Douala', times: ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00'] },
      { from: 'Douala', to: 'Bafoussam', times: ['06:30', '09:00', '11:30', '14:00', '16:30'] },
      { from: 'Douala', to: 'Dschang', times: ['07:00', '12:00'] },
    ],
  },
  {
    slug: 'touristique-express', name: 'Touristique Express', short: 'TE',
    tagline: 'The North, comfortably.',
    color: '#174AA6', color2: '#061733', rating: 4.5, reviews: 1544,
    phone: '+237699000303', whatsapp: '237699000303', email: 'info@touristique.cm',
    about: 'The reference for long-haul travel to the Adamawa, North and Far-North regions. Overnight VIP coaches with reclining seats and two-driver crews for safety.',
    amenities: ['Air conditioning', 'Reclining seats', 'USB charging', 'Blankets', '2-driver crew'],
    founded: 1998, fleet: 55, verified: true,
    refund: [
      { hours: 48, percent: 90 }, { hours: 12, percent: 65 }, { hours: 0, percent: 40 },
    ],
    luggage_policy: '2 bags free (max 30 kg). Hold luggage tagged at boarding — keep your tag stub.',
    cities: ['Yaounde', 'Ngaoundere', 'Garoua', 'Maroua', 'Bertoua'],
    routes: [
      { from: 'Yaounde', to: 'Ngaoundere', times: ['06:00', '18:00', '19:30'] },
      { from: 'Yaounde', to: 'Garoua', times: ['05:00', '17:00', '18:30'] },
      { from: 'Yaounde', to: 'Maroua', times: ['04:30', '16:00'] },
      { from: 'Yaounde', to: 'Bertoua', times: ['07:00', '10:00', '13:00', '16:00'] },
      { from: 'Ngaoundere', to: 'Garoua', times: ['07:00', '14:00'] },
    ],
  },
  {
    slug: 'musango', name: 'Musango Bus Service', short: 'MB',
    tagline: 'South-West & Littoral, done right.',
    color: '#3E7BE8', color2: '#0D2C63', rating: 4.4, reviews: 980,
    phone: '+237677000404', whatsapp: '237677000404', email: 'care@musango.cm',
    about: 'Musango links Buea, Limbe, Kumba and Douala with frequent daily departures and a reputation for careful driving on the mountain roads.',
    amenities: ['Air conditioning', 'USB charging', 'Music', 'Careful mountain drivers'],
    founded: 2008, fleet: 30, verified: true,
    refund: [
      { hours: 24, percent: 85 }, { hours: 4, percent: 60 }, { hours: 0, percent: 40 },
    ],
    luggage_policy: '1 bag free (max 20 kg). Extra bags 500 FCFA, tagged at the park.',
    cities: ['Douala', 'Buea', 'Limbe', 'Kumba'],
    routes: [
      { from: 'Douala', to: 'Buea', times: ['06:30', '08:00', '09:30', '11:00', '12:30', '14:00', '15:30', '17:00', '18:30'] },
      { from: 'Douala', to: 'Limbe', times: ['07:00', '09:00', '11:00', '13:00', '15:00', '17:00'] },
      { from: 'Douala', to: 'Kumba', times: ['07:30', '10:30', '13:30', '16:30'] },
      { from: 'Buea', to: 'Limbe', times: ['08:00', '12:00', '16:00'] },
    ],
  },
  {
    slug: 'amour-mezam', name: 'Amour Mezam Express', short: 'AM',
    tagline: 'The North-West veteran since 1985.',
    color: '#123A80', color2: '#3E7BE8', rating: 4.3, reviews: 1210,
    phone: '+237677000505', whatsapp: '237677000505', email: 'contact@amourmezam.cm',
    about: 'Amour Mezam has connected Bamenda to Douala and Yaoundé for four decades. Daily departures, experienced drivers and a direct line to the Bamenda highlands.',
    amenities: ['Air conditioning', 'Reclining seats', 'Luggage hold', 'Experienced drivers'],
    founded: 1985, fleet: 38, verified: true,
    refund: [
      { hours: 24, percent: 80 }, { hours: 6, percent: 60 }, { hours: 0, percent: 40 },
    ],
    luggage_policy: '2 bags free (max 25 kg). Goods & parcels accepted, tagged separately.',
    cities: ['Douala', 'Yaounde', 'Bamenda', 'Bafoussam'],
    routes: [
      { from: 'Douala', to: 'Bamenda', times: ['05:30', '07:00', '09:00', '12:00', '15:00'] },
      { from: 'Yaounde', to: 'Bamenda', times: ['05:30', '07:30', '12:00', '16:00'] },
      { from: 'Bafoussam', to: 'Bamenda', times: ['08:00', '11:00', '14:00', '17:00'] },
    ],
  },
  {
    slug: 'global-express', name: 'Global Express Voyages', short: 'GL',
    tagline: 'Coast to capital, in comfort.',
    color: '#0D2C63', color2: '#0EA5E9', rating: 4.6, reviews: 860,
    phone: '+237655000606', whatsapp: '237655000606', email: 'booking@globalexpress.cm',
    about: 'Global Express runs modern VIP coaches on the Douala–Yaoundé corridor and the southern route to Kribi and Ebolowa, with online seat selection and strict departure times.',
    amenities: ['Air conditioning', 'Free WiFi', 'USB charging', 'VIP lounge', 'Water'],
    founded: 2015, fleet: 26, verified: true,
    refund: [
      { hours: 24, percent: 90 }, { hours: 6, percent: 70 }, { hours: 0, percent: 50 },
    ],
    luggage_policy: '2 bags free (max 20 kg total). Valuables kept with passenger.',
    cities: ['Douala', 'Yaounde', 'Kribi', 'Ebolowa'],
    routes: [
      { from: 'Douala', to: 'Yaounde', times: ['06:30', '09:00', '11:00', '13:30', '15:30', '17:30'] },
      { from: 'Douala', to: 'Kribi', times: ['07:00', '10:00', '14:00'] },
      { from: 'Yaounde', to: 'Kribi', times: ['08:00', '13:00'] },
      { from: 'Yaounde', to: 'Ebolowa', times: ['08:30', '12:30', '16:30'] },
    ],
  },
  {
    slug: 'guaranti-express', name: 'Guaranti Express', short: 'GU',
    tagline: 'Your seat, guaranteed.',
    color: '#1D5FCC', color2: '#38BDF8', rating: 4.5, reviews: 720,
    phone: '+237699000707', whatsapp: '237699000707', email: 'seats@guaranti.cm',
    about: 'Guaranti Express built its name on one promise: a confirmed seat is never resold. Serving the West and North-West with numbered boarding and digital manifests.',
    amenities: ['Air conditioning', 'Numbered boarding', 'USB charging', 'Onboard TV'],
    founded: 2010, fleet: 24, verified: true,
    refund: [
      { hours: 24, percent: 90 }, { hours: 8, percent: 70 }, { hours: 0, percent: 45 },
    ],
    luggage_policy: '2 bags free (max 20 kg). Every bag gets a scannable tag.',
    cities: ['Douala', 'Bafoussam', 'Bamenda', 'Foumban', 'Dschang'],
    routes: [
      { from: 'Douala', to: 'Bafoussam', times: ['06:00', '08:30', '11:00', '13:30', '16:00'] },
      { from: 'Douala', to: 'Bamenda', times: ['06:00', '10:00', '14:00'] },
      { from: 'Bafoussam', to: 'Foumban', times: ['09:00', '13:00', '17:00'] },
      { from: 'Bafoussam', to: 'Dschang', times: ['08:00', '12:00', '16:00'] },
    ],
  },
  {
    slug: 'vatican-express', name: 'Vatican Express', short: 'VE',
    tagline: 'Faithful to the timetable.',
    color: '#0A2149', color2: '#1D5FCC', rating: 4.2, reviews: 650,
    phone: '+237677000808', whatsapp: '237677000808', email: 'info@vaticanexpress.cm',
    about: 'Vatican Express connects Douala and Yaoundé to the West region with affordable Classic coaches and a handful of VIP departures each day.',
    amenities: ['Music', 'Luggage hold', 'Affordable fares'],
    founded: 2006, fleet: 20, verified: false,
    refund: [
      { hours: 24, percent: 80 }, { hours: 6, percent: 55 }, { hours: 0, percent: 30 },
    ],
    luggage_policy: '1 bag free (max 15 kg). Extra bags negotiated at the park.',
    cities: ['Douala', 'Yaounde', 'Bafoussam'],
    routes: [
      { from: 'Douala', to: 'Bafoussam', times: ['05:30', '07:30', '09:30', '12:30', '15:30'] },
      { from: 'Yaounde', to: 'Bafoussam', times: ['06:00', '09:00', '12:00', '15:00'] },
      { from: 'Douala', to: 'Yaounde', times: ['05:00', '07:30', '10:30', '13:30', '16:30'] },
    ],
  },
  {
    slug: 'danay-express', name: 'Danay Express', short: 'DE',
    tagline: 'The eastern road specialists.',
    color: '#174AA6', color2: '#38BDF8', rating: 4.1, reviews: 430,
    phone: '+237655000909', whatsapp: '237655000909', email: 'danay@express.cm',
    about: 'Danay Express is the specialist of the eastern corridor: Yaoundé–Bertoua and beyond, with day and night departures and parcel services.',
    amenities: ['Air conditioning', 'Luggage hold', 'Parcel service', 'Night departures'],
    founded: 2009, fleet: 16, verified: false,
    refund: [
      { hours: 24, percent: 75 }, { hours: 6, percent: 50 }, { hours: 0, percent: 30 },
    ],
    luggage_policy: '2 bags free (max 25 kg). Parcels tagged & logged.',
    cities: ['Yaounde', 'Bertoua', 'Douala'],
    routes: [
      { from: 'Yaounde', to: 'Bertoua', times: ['06:00', '09:00', '12:00', '15:00', '18:00'] },
      { from: 'Douala', to: 'Bertoua', times: ['06:00', '17:00'] },
      { from: 'Bertoua', to: 'Yaounde', times: ['06:00', '09:00', '13:00', '16:00'] },
    ],
  },
  {
    slug: 'buca-voyages', name: 'Buca Voyages', short: 'BU',
    tagline: 'Proudly South-West.',
    color: '#3E7BE8', color2: '#0A2149', rating: 4.4, reviews: 510,
    phone: '+237677001010', whatsapp: '237677001010', email: 'ride@buca.cm',
    about: 'From the foot of Mount Cameroon, Buca Voyages runs clean, friendly shuttles between Buea, Limbe, Douala and Yaoundé.',
    amenities: ['Air conditioning', 'USB charging', 'Friendly crew', 'Music'],
    founded: 2014, fleet: 14, verified: true,
    refund: [
      { hours: 24, percent: 85 }, { hours: 6, percent: 65 }, { hours: 0, percent: 40 },
    ],
    luggage_policy: '1 bag free (max 20 kg). Surf & hike gear welcome, tagged.',
    cities: ['Buea', 'Limbe', 'Douala', 'Yaounde'],
    routes: [
      { from: 'Buea', to: 'Douala', times: ['06:00', '07:30', '09:00', '11:00', '13:00', '15:00', '17:00'] },
      { from: 'Limbe', to: 'Douala', times: ['06:30', '08:30', '10:30', '13:30', '16:00'] },
      { from: 'Buea', to: 'Yaounde', times: ['06:00', '10:00', '14:00'] },
    ],
  },
  {
    slug: 'mondial-express', name: 'Mondial Express', short: 'MO',
    tagline: 'A world of comfort.',
    color: '#0EA5E9', color2: '#0D2C63', rating: 4.6, reviews: 890,
    phone: '+237699001111', whatsapp: '237699001111', email: 'bonjour@mondial.cm',
    about: 'Mondial Express pairs international-standard coaches with hotel-grade service on the Douala–Yaoundé and coastal routes.',
    amenities: ['Air conditioning', 'Free WiFi', 'Extra legroom', 'Snacks', 'Onboard toilet', 'USB charging'],
    founded: 2016, fleet: 22, verified: true,
    refund: [
      { hours: 24, percent: 95 }, { hours: 6, percent: 75 }, { hours: 0, percent: 50 },
    ],
    luggage_policy: '2 bags free (max 25 kg). Priority tags for VIP tickets.',
    cities: ['Douala', 'Yaounde', 'Kribi', 'Limbe'],
    routes: [
      { from: 'Douala', to: 'Yaounde', times: ['07:00', '09:30', '12:00', '14:30', '17:00', '19:30'] },
      { from: 'Yaounde', to: 'Douala', times: ['07:00', '09:30', '12:00', '14:30', '17:00'] },
      { from: 'Douala', to: 'Kribi', times: ['08:00', '12:00', '16:00'] },
      { from: 'Douala', to: 'Limbe', times: ['08:00', '12:00', '16:00'] },
    ],
  },
  {
    slug: 'oasis-voyages', name: 'Oasis Voyages', short: 'OA',
    tagline: 'Refreshingly reliable.',
    color: '#123A80', color2: '#0EA5E9', rating: 4.3, reviews: 380,
    phone: '+237655001212', whatsapp: '237655001212', email: 'oasis@voyages.cm',
    about: 'Oasis Voyages serves the western highlands — Dschang, Foumban and Bafoussam — with comfortable mid-size coaches and student-friendly fares.',
    amenities: ['Air conditioning', 'Student fares', 'USB charging', 'Music'],
    founded: 2018, fleet: 12, verified: false,
    refund: [
      { hours: 24, percent: 85 }, { hours: 6, percent: 60 }, { hours: 0, percent: 40 },
    ],
    luggage_policy: '1 bag free (max 20 kg). Student luggage allowance doubled.',
    cities: ['Douala', 'Bafoussam', 'Dschang', 'Foumban', 'Yaounde'],
    routes: [
      { from: 'Douala', to: 'Dschang', times: ['06:30', '09:30', '13:00', '16:00'] },
      { from: 'Bafoussam', to: 'Foumban', times: ['08:30', '12:30', '16:30'] },
      { from: 'Yaounde', to: 'Dschang', times: ['07:00', '13:00'] },
      { from: 'Douala', to: 'Foumban', times: ['07:00', '13:00'] },
    ],
  },
];

// Terminal names per city (per agency, slightly varied)
const TERMINAL_NAMES = {
  Douala: ['Bonabéri Park', 'Ndokoti Park', 'Bépanda Park', 'Akwa Park'],
  Yaounde: ['Mvan Park', 'Nsam Park', 'Biyem-Assi Park', 'Mfoundi Park'],
  Bafoussam: ['Main Park', 'Tamdja Park'],
  Bamenda: ['Mile 2 Nkwen Park', 'Commercial Avenue Park'],
  Buea: ['Molyko Park', 'Great Soppo Park'],
  Limbe: ['Down Beach Park', 'Mile 1 Park'],
  Kribi: ['Grand Batanga Park', 'Centre Park'],
  Garoua: ['Central Park', 'Roumdé Park'],
  Maroua: ['Central Park', 'Domayo Park'],
  Ngaoundere: ['Central Park', 'Wakwa Park'],
  Bertoua: ['Central Park', 'Mokolo Park'],
  Ebolowa: ['Central Park', 'Nko\'ovos Park'],
  Dschang: ['Foto Park', 'Haoussa Park'],
  Foumban: ['Palace Park', 'Njindam Park'],
  Kumba: ['Fiango Park', 'Kumba Town Park'],
  Edea: ['Sanaga Park', 'Centre Park'],
};

export function terminalFor(agencyIdx, city, cityIdx) {
  const names = TERMINAL_NAMES[city] || ['Central Park'];
  return names[(agencyIdx + cityIdx) % names.length];
}

// Small deterministic jitter so terminals of different agencies aren't on the same point
export function terminalCoords(city, seed) {
  const src = [CITIES[city].lng, CITIES[city].lat];
  const r1 = Math.sin(seed * 12.9898) * 43758.5453;
  const r2 = Math.sin(seed * 78.233) * 12543.21;
  return {
    lng: src[0] + ((r1 - Math.floor(r1)) - 0.5) * 0.045,
    lat: src[1] + ((r2 - Math.floor(r2)) - 0.5) * 0.045,
  };
}

export const BUS_TYPES = {
  vip: { label: 'VIP 2+1', cols: [2, 1], rows: 10, multiplier: 1.6, perks: 'Extra legroom · A/C · USB' },
  express: { label: 'Express 2+2', cols: [2, 2], rows: 12, multiplier: 1.25, perks: 'A/C · USB · Reclining' },
  classic: { label: 'Classic 2+2', cols: [2, 2], rows: 14, multiplier: 1.0, perks: 'Standard comfort' },
};
