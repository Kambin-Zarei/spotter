import styles from './MyEvents.module.css';
import { deleteEvent, type EventResponse, getMyEvents } from '../api/events.ts';
import Calendar from '../components/Calendar.tsx';
import { formatLocation } from '../lib/location.ts';
import { useEffect, useState } from 'react';

const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Date(1984, i).toLocaleString('en-US', { month: 'long' }),
);

function formatEventTime(event: EventResponse): string {
  const start = new Date(event.event_time);
  const end = new Date(start.getTime() + event.duration_minutes * 60_000);
  const fmt: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: event.timezone,
  };
  const startStr = start.toLocaleTimeString('en-US', fmt);
  const endStr = end.toLocaleTimeString('en-US', fmt);
  if (startStr === endStr) return startStr;
  return `${startStr} – ${endStr}`;
}

export function MyEvents() {
  const now = new Date();
  const [month, setMonth] = useState<string>(
    now.toLocaleString('en-US', { month: 'long' }),
  );
  const [year, setYear] = useState<number>(now.getFullYear());
  const [selectedDate, setSelectedDate] = useState<number | null>(
    now.getDate(),
  );
  const [events, setEvents] = useState<EventResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const monthIdx = MONTHS.indexOf(month);

  const eventDays = new Set(
    events
      ?.filter((event) => {
        const d = new Date(event.event_time);
        return d.getMonth() === monthIdx && d.getFullYear() === year;
      })
      .map((event) => new Date(event.event_time).getDate()),
  );

  const filteredEvents = events?.filter((event) => {
    const d = new Date(event.event_time);
    const sameMonth = d.getMonth() === monthIdx;
    const sameYear = d.getFullYear() === year;
    if (selectedDate === null) return sameMonth && sameYear;
    return sameMonth && sameYear && d.getDate() === selectedDate;
  });

  useEffect(() => {
    setError(null);
    getMyEvents()
      .then(setEvents)
      .catch(() => setError('Failed to load events'))
      .finally(() => setLoading(false));
  }, []);

  function handleDelete(id: number) {
    setError(null);
    deleteEvent(id)
      .then(() => {
        setEvents((prev) => prev?.filter((e) => e.id !== id) ?? null);
      })
      .catch(() => setError('Failed to delete events'));
  }

  const dateStr =
    selectedDate !== null
      ? `${MONTHS[monthIdx]} ${selectedDate}, ${year}`
      : `${MONTHS[monthIdx]} ${year}`;

  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <div className={styles.calendarWrap}>
          <Calendar
            month={month}
            year={year}
            selectedDate={selectedDate}
            eventDays={eventDays}
            onMonthChange={setMonth}
            onYearChange={setYear}
            onDateSelect={setSelectedDate}
          />
        </div>
        <div className={styles.divider} />
        <div className={styles.panelWrap}>
          {error && <div className={styles.errorBanner}>{error}</div>}
          <div className={styles.panel}>
            {loading ? null : (
              <>
                <div className={styles.panelDate}>{dateStr}</div>
                <div className={styles.panelCount}>
                  {!filteredEvents
                    ? ''
                    : filteredEvents.length === 0
                      ? 'No events'
                      : filteredEvents.length === 1
                        ? '1 event'
                        : `${filteredEvents.length} events`}
                </div>
                {filteredEvents && filteredEvents.length > 0 ? (
                  filteredEvents.map((event) => (
                    <div key={event.id} className={styles.eventItem}>
                      <div className={styles.eventCat}>{event.category}</div>
                      <div className={styles.eventTitle}>{event.title}</div>
                      <div className={styles.eventTime}>
                        {formatEventTime(event)}
                      </div>
                      <div className={styles.eventLoc}>
                        {(() => {
                          const loc = formatLocation(event.location);
                          return (
                            <>
                              <div>{loc.name}</div>
                              {loc.address && <div>{loc.address}</div>}
                              {event.room && <div>{event.room}</div>}
                            </>
                          );
                        })()}
                      </div>
                      <div className={styles.eventDesc}>
                        {event.description}
                      </div>
                      <hr className={styles.eventSep} />
                      <button
                        className={styles.eventRemove}
                        onClick={() => handleDelete(event.id)}
                      >
                        Remove event
                      </button>
                    </div>
                  ))
                ) : (
                  <div className={styles.panelEmpty}>
                    No events recorded for this day.
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
