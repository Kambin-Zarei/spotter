import { useState } from 'react';
import styles from './EventListItem.module.css';
import { type EventResponse } from '../api/events.ts';
import { formatLocation } from '../lib/location.ts';

export default function EventListItem({
  event,
  onDelete,
}: {
  event: EventResponse;
  onDelete: (id: number) => void;
}) {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  const datetime = new Date(event.event_time);
  const day = datetime.getDate();
  const month = datetime.toLocaleString('en-US', { month: 'short' });
  const startTime = datetime.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: event.timezone,
  });
  const endTime = new Date(
    datetime.getTime() + event.duration_minutes * 60_000,
  ).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: event.timezone,
    timeZoneName: 'short',
  });

  return (
    <div className={styles.item} onClick={() => setIsExpanded((p) => !p)}>
      <div className={styles.topHalf}>
        <div className={styles.date}>
          <p className={styles.day}>{day}</p>
          <p className={styles.month}>{month}</p>
        </div>
        <div className={styles.content}>
          <p className={styles.category}>{event.category.toUpperCase()}</p>
          <h3 className={styles.name}>{event.title}</h3>
          <div className={styles.temporal}>
            <p className={styles.time}>
              {startTime}
              &ndash;
              {endTime}
            </p>
          </div>
        </div>
        <div className={styles.expandCollapseBtn}>
          {isExpanded ? '\u25BE' : '\u25B8'}
        </div>
        <div className={styles.deleteBtn} onClick={() => onDelete(event.id)}>
          {'\u2715'}
        </div>
      </div>
      {isExpanded && (
        <div className={styles.bottomHalf}>
          <p className={styles.description}>{event.description}</p>
          {event.location &&
            (() => {
              const fmt = formatLocation(event.location);
              return (
                <>
                  <p className={styles.location}>{fmt.name}</p>
                  {fmt.address && (
                    <p className={styles.address}>{fmt.address}</p>
                  )}
                </>
              );
            })()}
          {event.room && <p className={styles.room}>{event.room}</p>}
        </div>
      )}
    </div>
  );
}
