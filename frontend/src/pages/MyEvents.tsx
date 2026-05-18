import styles from './MyEvents.module.css';
import { deleteEvent, type EventResponse, getMyEvents } from '../api/events.ts';
import Calendar from '../components/Calendar.tsx';
import EventListItem from '../components/EventListItem.tsx';
import { useEffect, useState } from 'react';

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
  const [loading, setLoading] = useState<boolean>(true);

  const MONTHS = Array.from({ length: 12 }, (_, i) =>
    new Date(1984, i).toLocaleString('en-US', { month: 'long' }),
  );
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
    getMyEvents()
      .then(setEvents)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  function handleDelete(id: number) {
    deleteEvent(id)
      .then(() => {
        setEvents((prev) => prev?.filter((e) => e.id !== id) ?? null);
      })
      .catch(console.error);
  }

  return (
    <>
      <div
        className={`${styles.page}${events && events.length > 0 ? '' : ' ' + styles.noEvents}`}
      >
        <div className={styles.content}>
          <div className={styles.left}>
            <div className={styles.headings}>
              <h1 className={styles.title}>My Events</h1>
              <h2 className={styles.subtitle}>Events you have created.</h2>
            </div>
            <div className={styles.widget}>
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
        </div>
        <main className={styles.events}>
            {loading ? null : filteredEvents && filteredEvents.length > 0 ? (
              filteredEvents.map((event: EventResponse) => (
                <EventListItem
                  key={event.id}
                  event={event}
                  onDelete={handleDelete}
                />
              ))
            ) : (
              <p className={styles.noEventsText}>No events found.</p>
            )}
          </main>
        </div>
      </div>
    </>
  );
}
