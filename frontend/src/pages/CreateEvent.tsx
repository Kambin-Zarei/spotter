import { useState, useRef, useEffect } from 'react';
import styles from './CreateEvent.module.css';
import { client } from '../api/client.ts';
import { createEvent } from '../api/events.ts';
import { VALID_CATEGORIES } from '../lib/categories.ts';
import { formatLocation } from '../lib/location.ts';
import { extractErrorMessage } from './AuthPage.tsx';
import Dropdown from '../components/Dropdown.tsx';
import Calendar from '../components/Calendar.tsx';

interface GeocodeSuggestion {
  display_name: string;
  lon: string;
  lat: string;
}

const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Date(1984, i).toLocaleString('en-US', { month: 'long' }),
);

export function CreateEvent() {
  const now = new Date();
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [room, setRoom] = useState('');
  const [coordinates, setCoordinates] = useState<[number, number] | null>(null);
  const [duration, setDuration] = useState('');
  const [category, setCategory] = useState('');
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [successTitle, setSuccessTitle] = useState<string | null>(null);
  const [calMonth, setCalMonth] = useState(
    now.toLocaleString('en-US', { month: 'long' }),
  );
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [selectedDate, setSelectedDate] = useState<number | null>(
    now.getDate(),
  );
  const [selectedTime, setSelectedTime] = useState(() => {
    const t = new Date(Date.now() + 2 * 60 * 60 * 1000);
    return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
  });

  useEffect(() => {
    if (!successTitle) return;
    const timer = setTimeout(() => setSuccessTitle(null), 5000);
    return () => clearTimeout(timer);
  }, [successTitle]);

  async function fetchSuggestions(value: string) {
    if (value.length < 3) {
      setSuggestions([]);
      return;
    }
    try {
      const res = await client.get(
        `/geocode/search?q=${encodeURIComponent(value)}&limit=4`,
      );
      const data = res.data;
      setSuggestions(data.results ?? []);
    } catch {
      setSuggestions([]);
    }
  }

  function handleLocationInput(value: string) {
    setLocation(value);
    setCoordinates(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(value), 400);
  }

  function handleSelectSuggestion(item: GeocodeSuggestion) {
    setLocation(item.display_name);
    setCoordinates([parseFloat(item.lon), parseFloat(item.lat)]);
    setSuggestions([]);
  }

  async function handleSubmit() {
    const errs: string[] = [];
    if (!title) errs.push('Title is required.');
    if (!coordinates)
      errs.push('Please select a location from the suggestions.');
    if (!selectedDate || !selectedTime) errs.push('Event time is required.');
    if (!duration || parseInt(duration) < 15)
      errs.push('Duration must be at least 15 minutes.');
    if (!category) errs.push('Category is required.');
    if (errs.length > 0) {
      setErrors(errs);
      return;
    }
    setErrors([]);
    setLoading(true);

    try {
      await createEvent({
        title,
        description,
        location,
        room: room || null,
        coordinates: coordinates!,
        event_time: new Date(
          calYear,
          MONTHS.indexOf(calMonth),
          selectedDate!,
          ...selectedTime.split(':').map(Number),
        ).toISOString(),
        duration_minutes: parseInt(duration),
        category,
      });
      setSuccessTitle(title);
      setTitle('');
      setDescription('');
      setLocation('');
      setRoom('');
      setCoordinates(null);
      setCalMonth(now.toLocaleString('en-US', { month: 'long' }));
      setCalYear(now.getFullYear());
      setSelectedDate(null);
      setSelectedTime('');
      setDuration('');
      setCategory('');
    } catch (err) {
      setErrors(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const previewTime =
    selectedDate && selectedTime
      ? new Date(
          calYear,
          MONTHS.indexOf(calMonth),
          selectedDate,
          ...selectedTime.split(':').map(Number),
        ).toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })
      : null;

  const locFmt = location ? formatLocation(location) : null;

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Create Event</h1>
      <h2 className={styles.sub}>Add a new event to the map.</h2>

      {successTitle && (
        <div className={styles.successBanner}>
          <div className={styles.successTimerBar} />
          <span>"{successTitle}" created successfully.</span>
        </div>
      )}

      <div className={styles.content}>
        <div className={styles.form}>
          <div className={styles.field}>
            <label className={styles.label}>Title</label>
            <input
              className={styles.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Event name"
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Description</label>
            <textarea
              className={styles.textarea}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this event about?"
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Location</label>
            <div className={styles.autocompleteWrapper}>
              <input
                className={styles.input}
                value={location}
                onChange={(e) => handleLocationInput(e.target.value)}
                placeholder="Search for a location..."
              />
              {suggestions.length > 0 && (
                <div className={styles.autocompleteDropdown}>
                  {suggestions.map((s: GeocodeSuggestion, i) => (
                    <div
                      key={i}
                      className={styles.autocompleteItem}
                      onClick={() => handleSelectSuggestion(s)}
                    >
                      {s.display_name}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Room (optional)</label>
            <input
              className={styles.input}
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g. Room 301"
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Date</label>
            <Calendar
              month={calMonth}
              year={calYear}
              selectedDate={selectedDate}
              onMonthChange={setCalMonth}
              onYearChange={setCalYear}
              onDateSelect={setSelectedDate}
            />
          </div>
          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label}>Time</label>
              <input
                className={styles.input}
                type="time"
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Duration (minutes)</label>
              <input
                className={styles.input}
                type="number"
                min="15"
                placeholder="15"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Category</label>
            <Dropdown
              options={VALID_CATEGORIES.map((c) => ({ value: c, label: c }))}
              value={category}
              onChange={setCategory}
              placeholder="Select a category"
            />
          </div>

          {errors.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {errors.map((e, i) => (
                <p key={i} className={styles.error}>
                  {e}
                </p>
              ))}
            </div>
          )}

          {loading ? (
            <button className={styles.btnLoading} disabled>
              <span className={styles.dots}>
                <span className={styles.dot} />
                <span className={styles.dot} />
                <span className={styles.dot} />
              </span>
            </button>
          ) : (
            <button className={styles.submit} onClick={handleSubmit}>
              Create Event →
            </button>
          )}
        </div>

        <div className={styles.preview}>
          <div className={styles.previewSep}>— ◆ —</div>
          {title || location || category ? (
            <div className={styles.previewCard}>
              {category && (
                <div className={styles.previewCategory}>{category}</div>
              )}
              <div className={styles.previewTitle}>
                {title || 'Untitled event'}
              </div>
              {locFmt && (
                <div>
                  <div className={styles.previewLocation}>{locFmt.name}</div>
                  {locFmt.address && (
                    <div className={styles.previewAddress}>
                      {locFmt.address}
                    </div>
                  )}
                </div>
              )}
              {room && <div className={styles.previewRoom}>{room}</div>}
              {previewTime ? (
                <div className={styles.previewTime}>
                  {previewTime}
                  {duration ? ` · ${duration} min` : ''}
                </div>
              ) : (
                <div className={styles.previewTime}>No date set yet</div>
              )}
            </div>
          ) : (
            <p className={styles.previewEmpty}>
              Your event preview will appear here.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
