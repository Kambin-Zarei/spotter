import { useState } from 'react';

import styles from './Calendar.module.css';

export default function Calendar({
  month,
  year,
  selectedDate,
  eventDays,
  onMonthChange,
  onYearChange,
  onDateSelect,
}: {
  month: string;
  year: number;
  selectedDate: number | null;
  eventDays?: Set<number>;
  onMonthChange: (m: string) => void;
  onYearChange: (y: number) => void;
  onDateSelect: (d: number | null) => void;
}) {
  const MONTHS = Array.from({ length: 12 }, (_, i) =>
    new Date(1984, i).toLocaleString('en-US', { month: 'long' }),
  );
  const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const now = new Date();

  const [pickerActive, setPickerActive] = useState<boolean>(false);

  const monthIdx = MONTHS.indexOf(month);
  const firstDay = new Date(year, monthIdx, 1).getDay();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const cellCount = firstDay + daysInMonth;

  function stepMonth(delta: number) {
    if (monthIdx == 0) {
      onYearChange(year - 1);
    } else if (monthIdx == MONTHS.length - 1) {
      onYearChange(year + 1);
    }

    onMonthChange(MONTHS[(monthIdx + delta + 12) % MONTHS.length]);
    onDateSelect(null);
  }

  return (
    <div className={styles.calendar}>
      <div className={styles.header}>
        <div className={styles.nav}>
          <div className={styles.guillemet} onClick={() => stepMonth(-1)}>
            {'\u2039'}
          </div>
          <div
            className={styles.monthYear}
            onClick={() => {
              setPickerActive((p) => !p);
            }}
          >
            {month} {year}
          </div>
          <div className={styles.guillemet} onClick={() => stepMonth(1)}>
            {'\u203A'}
          </div>
        </div>

        {pickerActive && (
          <div className={styles.pickers}>
            <select
              value={month}
              className={styles.select}
              onChange={(e) => onMonthChange(e.target.value)}
            >
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <select
              className={styles.select}
              value={year}
              onChange={(e) => onYearChange(Number(e.target.value))}
            >
              {Array.from(
                { length: 20 },
                (_, i) => now.getFullYear() - 10 + i,
              ).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div className={styles.grid}>
        {/* Days of the week */}
        {Array.from({ length: 7 }, (_, i) => (
          <div
            key={`weekday-${i}`}
            className={`${styles.weekday} ${styles.cell}`}
          >
            {WEEKDAYS[i]}
          </div>
        ))}

        {/* Day grid cells */}
        {Array.from({ length: cellCount }, (_, i) => {
          const isDay = i >= firstDay;
          const isToday =
            i - firstDay + 1 == now.getDate() &&
            monthIdx == now.getMonth() &&
            year == now.getFullYear();
          const isSelected = i - firstDay + 1 == selectedDate;
          return (
            <div
              key={`calendar-cell-${i}`}
              className={`${styles.day} ${styles.cell}${isDay ? (isToday ? ' ' + styles.today : '') : ' ' + styles.empty}${isSelected ? ' ' + styles.selected : ''}`}
              onClick={() =>
                onDateSelect(
                  selectedDate == i - firstDay + 1 ? null : i - firstDay + 1,
                )
              }
            >
              {isDay ? (
                <>
                  <span className={styles.span}>{i - firstDay + 1}</span>
                  {eventDays?.has(i - firstDay + 1) && <div className={styles.dot} />}
                </>
              ) : (
                ''
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
