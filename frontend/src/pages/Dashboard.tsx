import { getNearbyEvents, type EventResponse } from '../api/events.ts';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { VALID_CATEGORIES } from '../lib/categories.ts';
import { formatLocation } from '../lib/location.ts';
import { useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Circle,
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet';
import { IconCurrentLocation } from '@tabler/icons-react';

import styles from './Dashboard.module.css';

const DEFAULT_CENTER: [number, number] = [39.8283, -98.5795];
const DEFAULT_ZOOM: number = 16;
const FALLBACK_ZOOM: number = 4;
const DEFAULT_RADIUS = 5000; // meters
const DEFAULT_LAYER_URL: string =
  'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

function ZoomControls({ mapRef }: { mapRef: React.RefObject<L.Map> }) {
  return (
    <div className={styles.zoomControls}>
      <button
        className={styles.zoomIn}
        onClick={() => mapRef.current!.zoomIn()}
      >
        +
      </button>
      <div className={styles.sep}></div>
      <button
        className={styles.zoomOut}
        onClick={() => mapRef.current!.zoomOut()}
      >
        &ndash;
      </button>
    </div>
  );
}

function MapControl({
  position,
  children,
}: {
  position: 'topleft' | 'topright' | 'bottomleft' | 'bottomright';
  children: React.ReactNode;
}) {
  const map = useMap();
  const containerRef = useRef<HTMLDivElement>(document.createElement('div'));

  useEffect(() => {
    const control = new L.Control({ position });
    control.onAdd = () => {
      L.DomEvent.disableClickPropagation(containerRef.current);
      L.DomEvent.disableScrollPropagation(containerRef.current);
      return containerRef.current;
    };
    control.addTo(map);
    return () => {
      control.remove();
    };
  }, [map, position]);

  return createPortal(children, containerRef.current);
}

const redIcon = L.divIcon({
  className: '',
  html: `<div style="width:12px;height:12px;background:#D42020;border:2px solid #fff;border-radius:50%;"></div>`,
  iconSize: [12, 12],
  iconAnchor: [6, 6],
  popupAnchor: [0, -10],
});

const userIcon = L.divIcon({
  className: '',
  html: `
    <div style="position:relative;width:30px;height:30px;">
      <div style="position:absolute;inset:0;background:rgba(212,32,32,0.15);border-radius:50%;animation:pulse 2s infinite;"></div>
      <div style="position:absolute;top:7px;left:7px;width:16px;height:16px;background:#D42020;border:3px solid #fff;border-radius:50%;"></div>
    </div>
  `,
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

export function Dashboard() {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(
    null,
  );
  const [center, setCenter] = useState<[number, number] | null>(null);
  const [radius, setRadius] = useState(() =>
    userLocation ? DEFAULT_RADIUS : 40_000_000,
  );
  const [category, setCategory] = useState<string>('');
  const [catOpen, setCatOpen] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [events, setEvents] = useState<EventResponse[] | null>(null);
  const mapRef = useRef<L.Map>(null!);
  const userToggledZoom = useRef(false);

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation([position.coords.latitude, position.coords.longitude]);
        setCenter([position.coords.latitude, position.coords.longitude]);
        setRadius(DEFAULT_RADIUS);
      },
      () => setCenter(DEFAULT_CENTER),
    );
  }, []);

  useEffect(() => {
    if (center == null) {
      return;
    }

    getNearbyEvents(
      (userLocation ?? center)[1],
      (userLocation ?? center)[0],
      radius,
      category,
    )
      .then((res) => setEvents(res.events))
      .catch(() => {});
  }, [center, radius, category]);

  useEffect(() => {
    if (center && mapRef.current && !userToggledZoom.current) {
      mapRef.current.setView(
        center,
        userLocation ? DEFAULT_ZOOM : FALLBACK_ZOOM,
      );
    }
    userToggledZoom.current = false;
  }, [center, userLocation]);

  useEffect(() => {
    if (!catOpen) return;
    function handleClick(e: MouseEvent) {
      if (catRef.current && !catRef.current.contains(e.target as Node)) {
        setCatOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [catOpen]);

  const handleCatSelect = useCallback((val: string) => {
    setCategory(val);
    setCatOpen(false);
  }, []);

  return (
    <div className={styles.page}>
      <MapContainer
        className={styles.map}
        center={center ?? DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        zoomControl={false}
        ref={mapRef as any}
      >
        <MapControl position="topleft">
          <ZoomControls mapRef={mapRef} />
        </MapControl>
        {userLocation && (
          <MapControl position="bottomleft">
            <button
              className={styles.locateBtn}
              onClick={() => {
                if (mapRef.current && userLocation) {
                  mapRef.current.setView(userLocation, DEFAULT_ZOOM);
                }
              }}
              aria-label="Center on my location"
            >
              <IconCurrentLocation size={16} />
            </button>
          </MapControl>
        )}
        <MapControl position="topright">
          <button
            className={styles.filterToggle}
            onClick={() => setFilterOpen(!filterOpen)}
            aria-label="Toggle filters"
          >
            {filterOpen ? 'Close' : 'Filters'}
          </button>
          <div
            className={`${styles.filters}${filterOpen ? ' ' + styles.filtersOpen : ''}`}
          >
            <div className={styles.catDropdown} ref={catRef}>
              <button
                className={
                  category ? styles.catTriggerActive : styles.catTrigger
                }
                onClick={() => setCatOpen(!catOpen)}
              >
                {category || 'Category'}
              </button>
              {catOpen && (
                <div className={styles.catMenu}>
                  <div
                    className={
                      !category ? styles.catItemActive : styles.catItem
                    }
                    onClick={() => handleCatSelect('')}
                  >
                    All
                  </div>
                  {VALID_CATEGORIES.map((c) => (
                    <div
                      key={c}
                      className={
                        c === category ? styles.catItemActive : styles.catItem
                      }
                      onClick={() => handleCatSelect(c)}
                    >
                      {c}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {userLocation && (
              <div className={styles.filterPill}>
                <span className={styles.filterLabel}>Radius</span>
                <input
                  type="range"
                  className={styles.radiusSlider}
                  min={100}
                  max={5000}
                  step={100}
                  value={radius}
                  onChange={(e) => setRadius(parseInt(e.target.value))}
                />
                <span className={styles.filterValue}>
                  {radius >= 1000 ? `${radius / 1000}km` : `${radius}m`}
                </span>
              </div>
            )}
          </div>
        </MapControl>
        <TileLayer
          url={DEFAULT_LAYER_URL}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        />
        {events?.map((event, i) => {
          const eventDate = new Date(event.event_time);
          const dateStr = eventDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          });
          const timeStr = eventDate.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
          });
          const endDate = new Date(
            eventDate.getTime() + event.duration_minutes * 60_000,
          );
          const endStr = endDate.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            timeZone: event.timezone,
            timeZoneName: 'short',
          });
          const now = new Date();
          const isToday = eventDate.toDateString() === now.toDateString();
          return (
            <Marker
              key={i}
              position={[event.coordinates[1], event.coordinates[0]]}
              icon={redIcon}
              eventHandlers={{
                click: (e) => {
                  userToggledZoom.current = true;
                  setCenter([e.latlng.lat, e.latlng.lng]);
                  mapRef.current?.setView(
                    [e.latlng.lat, e.latlng.lng],
                    DEFAULT_ZOOM,
                  );
                },
              }}
            >
              <Popup autoPan={false} autoClose={false} offset={[0, 15]}>
                <p className={styles.popupCat}>{event.category}</p>
                <h2 className={styles.popupTitle}>{event.title}</h2>
                <p className={styles.popupTime}>
                  {(isToday ? 'Today' : dateStr) +
                    ' \u00B7 ' +
                    `${timeStr} \u2013 ${endStr}`}
                </p>
                <p className={styles.popupLoc}>
                  {formatLocation(event.location).name}
                  {event.room ? ', ' + event.room : ''}
                </p>
                <hr className={styles.popupSep} />
                <p className={styles.popupDesc}>{event.description}</p>
              </Popup>
            </Marker>
          );
        })}
        {userLocation && (
          <>
            <Circle
              center={userLocation}
              radius={radius}
              pathOptions={{
                color: '#D42020',
                fillColor: '#D42020',
                fillOpacity: 0.1,
                weight: 1.5,
                opacity: 0.4,
              }}
            />
            <Marker position={userLocation} icon={userIcon} />
          </>
        )}
      </MapContainer>
    </div>
  );
}
