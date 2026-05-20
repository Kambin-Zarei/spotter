import client from './client.ts';

export interface CreateEventData {
  title: string;
  description: string | null;
  location: string;
  room: string | null;
  coordinates: [number, number];
  event_time: string;
  duration_minutes: number;
  category: string;
}

export interface EventResponse extends CreateEventData {
  id: number;
  user_id: number;
  timezone: string;
  created_at: string;
}

export interface NearbyEventsResponse {
  message: string;
  events: EventResponse[];
}

export async function createEvent(
  data: CreateEventData,
): Promise<EventResponse> {
  const res = await client.post('/events/', data);
  return res.data;
}

export async function getEvent(id: number): Promise<EventResponse> {
  const res = await client.get(`/events/${id}`);
  return res.data;
}

export async function getMyEvents(): Promise<EventResponse[]> {
  const res = await client.get('/events/my-events');
  return res.data;
}

export async function deleteEvent(id: number): Promise<void> {
  const res = await client.delete(`/events/${id}`);
}

export async function getNearbyEvents(
  longitude: number,
  latitude: number,
  radius_meters: number,
  category?: string,
): Promise<NearbyEventsResponse> {
  let url = `/events/nearby?longitude=${longitude}&latitude=${latitude}&radius_meters=${radius_meters}`;
  if (category) url += `&category=${encodeURIComponent(category)}`;
  const res = await client.get(url);
  return res.data;
}
