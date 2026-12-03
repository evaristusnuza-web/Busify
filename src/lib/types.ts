export interface User {
  id: string; name: string; email: string; phone?: string | null; verified: boolean; created_at: number;
}

export interface RefundTier { hours: number; percent: number }

export interface Agency {
  id: string; slug: string; name: string; short: string; tagline: string;
  color: string; color2: string; rating: number; reviews: number;
  phone: string; whatsapp: string; email: string; about: string;
  amenities: string[]; founded: number; fleet: number; verified: boolean;
  refund_policy: RefundTier[]; luggage_policy: string;
  cities?: string[]; routes_count?: number; from_price?: number | null;
}

export interface Station {
  id: string; agency_id: string; city: string; name: string; address: string;
  lat: number; lng: number; distance_km?: number;
  agency_name?: string; agency_slug?: string; short?: string; color?: string; phone?: string;
}

export type TripStatus = 'scheduled' | 'boarding' | 'in_transit' | 'arrived' | 'cancelled';

export interface Trip {
  id: string; agency: Agency; from_city: string; to_city: string;
  depart_at: number; arrive_at: number; eff_depart_at: number; eff_arrive_at: number;
  delay_min: number; status: TripStatus; price: number; bus_type: 'vip' | 'express' | 'classic';
  bus_type_label: string; bus_no: string; seats_total: number; seats_left: number;
  platform: string; distance_km: number; duration_min: number;
  progress: number; speed: number; eta_min: number | null; cancel_reason?: string | null; curve: number;
}

export interface Seat { no: number; status: 'available' | 'booked' | 'held' | 'mine' }
export interface SeatLayout { label: string; cols: [number, number]; rows: number; multiplier: number; perks: string }

export interface TripDetail {
  trip: Trip; seats: Seat[]; layout: SeatLayout;
  my_hold: { id: string; seats: number[]; expires_at: number } | null;
  from_station: Station | null; to_station: Station | null;
}

export interface Luggage { tag: string; description: string; weight: number; status: string }
export interface Passenger { seat: number; name: string; id_number?: string | null }

export interface Payment {
  reference: string; status: 'PENDING' | 'SUCCESSFUL' | 'FAILED'; mode: 'demo' | 'live';
  operator?: string; phone?: string; ussd_code?: string | null; amount?: number;
}

export interface Booking {
  id: string; reference: string; status: 'pending_payment' | 'paid' | 'completed' | 'cancelled';
  seats: number[]; passengers: Passenger[]; contact: { name: string; phone: string; email: string };
  luggage: Luggage[]; amount: number; fee: number; total: number; service_fee: number; luggage_fee: number;
  payment_method?: string | null; payment_ref?: string | null; payment: Payment | null;
  refund_amount?: number | null; refund_status?: string | null; refund_ref?: string | null;
  created_at: number; cancelled_at?: number | null;
  trip: Trip; position: { lng: number; lat: number };
  from_station: Station | null; to_station: Station | null; agency: Agency;
}

export interface LiveBus {
  trip_id: string; bus_no: string; from: string; to: string; status: TripStatus;
  color: string; agency: string; short: string; progress: number; speed: number;
  eta_min: number | null; position: { lng: number; lat: number }; curve: number;
}

export interface AppNotification {
  id: string; user_id: string; type: string; title: string; body: string;
  trip_id?: string | null; booking_id?: string | null; read: boolean; created_at: number;
}

export interface PopularRoute {
  from: string; to: string; km: number; from_price: number; agencies: number; next_depart_at: number | null;
}

export interface AgencyRoute { from: string; to: string; times: string[]; km: number; from_price: number }

export interface Meta {
  cities: Record<string, { lng: number; lat: number; region: string; label: string }>;
  payments_mode: 'demo' | 'live';
  demo_account: { email: string; password: string };
  bus_types: Record<string, SeatLayout>;
}
