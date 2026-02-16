
export interface Trip {
  id: string;
  destination: string;
  startDate: string;
  endDate: string;
  headerImage?: string; 
  createdAt: number;
  documents: Document[];
  itinerary: ItineraryDay[];
  suitcases: Suitcase[];
  todoList: ListItem[];
  flightInfo?: FlightInfo; 
}

export interface PassengerSeat {
  name: string;
  seat: string;
}

export interface FlightInfo {
  airline?: string;
  flightNumber?: string;
  origin?: string;
  originIata?: string;
  destination?: string;
  destIata?: string;
  departureDate?: string;
  departureTime?: string;
  arrivalTime?: string;
  gate?: string;
  seat?: string; 
  passengerSeats?: PassengerSeat[]; 
  confirmationCode?: string;
}

export interface Suitcase {
  id: string;
  name: string;
  type: 'personal' | 'cabin' | 'checked';
  maxWeight: number;
  dimensions: string;
  items: PackingItem[];
}

export interface PackingItem {
  id: string;
  text: string;
  image?: string; 
  completed: boolean;
}

export interface Document {
  id: string;
  name: string;
  type: 'flight' | 'hotel' | 'other';
  contentType: 'text' | 'file';
  content: string; 
  mimeType?: string; 
}

export interface ItineraryDay {
  day: number;
  date: string;
  activities: Activity[];
}

export interface Activity {
  id: string;
  time: string;
  title: string;
  location?: string;
  notes?: string;
  imageUrl?: string; 
  mapUrl?: string; // Nuevo campo para el enlace de Google Maps
}

export interface ListItem {
  id: string;
  text: string;
  completed: boolean;
  category?: string;
  dueDate?: string; 
}

export type ViewState = 'HOME' | 'TRIP_DATA' | 'ITINERARY' | 'PACKING' | 'TODO';
