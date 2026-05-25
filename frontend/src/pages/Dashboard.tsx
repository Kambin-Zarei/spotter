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
const DARK_LAYER_URL: string =
  'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

function ZoomControls({ mapRef }: { mapRef: React.RefObject<L.Map | null> }) {
  return (
    <div className={styles.zoomControls}>
      <button
        className={styles.zoomIn}
        onClick={() => mapRef.current?.zoomIn()}
      >
        +
      </button>
      <div className={styles.sep}></div>
      <button
        className={styles.zoomOut}
        onClick={() => mapRef.current?.zoomOut()}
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
  const [container] = useState<HTMLDivElement>(() =>
    document.createElement('div'),
  );

  useEffect(() => {
    const control = new L.Control({ position });
    control.onAdd = () => {
      L.DomEvent.disableClickPropagation(container);
      L.DomEvent.disableScrollPropagation(container);
      return container;
    };
    control.addTo(map);
    return () => {
      control.remove();
    };
  }, [container, map, position]);

  return createPortal(children, container);
}

const redIcon = L.divIcon({
  className: '',
  html: `<div class="${styles.eventDot}"></div>`,
  iconSize: [12, 12],
  iconAnchor: [6, 6],
  popupAnchor: [0, -10],
});

const userIcon = L.divIcon({
  className: '',
  html: `
    <div style="position:relative;width:30px;height:30px;">
      <div class="${styles.userPulse}"></div>
      <div class="${styles.userDot}"></div>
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
  const [nearbyOnly, setNearbyOnly] = useState(true);
  const [category, setCategory] = useState<string>('');
  const [catOpen, setCatOpen] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [events, setEvents] = useState<EventResponse[] | null>(null);
  const [tileUrl, setTileUrl] = useState(() =>
    document.documentElement.getAttribute('data-theme') === 'dark'
      ? DARK_LAYER_URL
      : DEFAULT_LAYER_URL,
  );
  const [accentColor, setAccentColor] = useState(
    () =>
      getComputedStyle(document.documentElement)
        .getPropertyValue('--color-accent')
        .trim() || '#D42020',
  );
  const mapRef = useRef<L.Map | null>(null);
  const userToggledZoom = useRef(false);
  const fetchRef = useRef(0);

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
    const id = ++fetchRef.current;
    getNearbyEvents(
      (userLocation ?? center)[1],
      (userLocation ?? center)[0],
      radius,
      category,
    )
      .then((res) => {
        if (id === fetchRef.current) setEvents(res.events);
      })
      .catch(() => {});
  }, [category, center, radius, userLocation]);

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
    const observer = new MutationObserver(() => {
      const isDark =
        document.documentElement.getAttribute('data-theme') === 'dark';
      setTileUrl(isDark ? DARK_LAYER_URL : DEFAULT_LAYER_URL);
      setAccentColor(
        getComputedStyle(document.documentElement)
          .getPropertyValue('--color-accent')
          .trim() || '#D42020',
      );
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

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
        minZoom={2.5}
        maxBounds={[
          [-90, -180],
          [90, 180],
        ]}
        maxBoundsViscosity={1.0}
        ref={mapRef}
        zoom={DEFAULT_ZOOM}
        zoomControl={false}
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
                  className={`${styles.radiusSlider}${!nearbyOnly ? ' ' + styles.radiusSliderDim : ''}`}
                  min={100}
                  max={5000}
                  step={100}
                  value={radius}
                  disabled={!nearbyOnly}
                  onChange={(e) => setRadius(parseInt(e.target.value))}
                />
                <span
                  className={`${styles.filterValue}${!nearbyOnly ? ' ' + styles.filterValueDim : ''}`}
                >
                  {nearbyOnly
                    ? radius >= 1000
                      ? `${radius / 1000}km`
                      : `${radius}m`
                    : '∞'}
                </span>
                <div className={styles.sigilPair}>
                  <button
                    className={`${styles.sigilOpt}${nearbyOnly ? ' ' + styles.sigilOptActive : ''}`}
                    onClick={() => {
                      setNearbyOnly(true);
                      setRadius(DEFAULT_RADIUS);
                    }}
                  >
                    Nearby
                  </button>
                  <button
                    className={`${styles.sigilOpt}${!nearbyOnly ? ' ' + styles.sigilOptActive : ''}`}
                    onClick={() => {
                      setNearbyOnly(false);
                      setRadius(40_000_000);
                    }}
                  >
                    All
                  </button>
                </div>
              </div>
            )}
          </div>
        </MapControl>
        <TileLayer
          url={tileUrl}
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
              zIndexOffset={1000}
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
                color: accentColor,
                fillColor: accentColor,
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
