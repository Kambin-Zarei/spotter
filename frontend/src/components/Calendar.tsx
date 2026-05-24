import { useState } from 'react';
import styles from './Calendar.module.css';

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS = ['Su','Mo','Tu','We','Th','Fr','Sa'];

interface CalendarProps {
  month: string;
  year: number;
  selectedDate: number | null;
  eventDays?: Set<number>;
  onMonthChange: (m: string) => void;
  onYearChange: (y: number) => void;
  onDateSelect: (d: number | null) => void;
}

export default function Calendar({
  month,
  year,
  selectedDate,
  eventDays,
  onMonthChange,
  onYearChange,
  onDateSelect,
}: CalendarProps) {
  const now = new Date();
  const [pickerMode, setPickerMode] = useState<'month' | 'year' | null>(null);
  const [yearRangeStart, setYearRangeStart] = useState(
    Math.floor(now.getFullYear() / 12) * 12,
  );

  const monthIdx = MONTHS.indexOf(month);
  const firstDay = new Date(year, monthIdx, 1).getDay();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const prevDays = new Date(year, monthIdx, 0).getDate();
  const cellCount = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  function stepMonth(delta: number) {
    let m = monthIdx + delta;
    let y = year;
    if (m < 0) { m = 11; y--; }
    else if (m > 11) { m = 0; y++; }
    onMonthChange(MONTHS[m]);
    onYearChange(y);
    setPickerMode(null);
  }

  function handleMonthPickerSelect(idx: number) {
    onMonthChange(MONTHS[idx]);
    setPickerMode(null);
  }

  function handleYearPickerSelect(y: number) {
    onYearChange(y);
    setPickerMode(null);
  }

  return (
    <div className={styles.calendar}>
      <div className={styles.calHeader}>
        <button className={styles.calNav} onClick={() => stepMonth(-1)}>
          {'\u2039'}
        </button>
        <button
          className={styles.monthBtn}
          onClick={() => setPickerMode(pickerMode === 'month' ? null : 'month')}
        >
          {month}
        </button>
        <button className={styles.calNav} onClick={() => stepMonth(1)}>
          {'\u203A'}
        </button>
      </div>
      <button
        className={styles.yearBtn}
        onClick={() => setPickerMode(pickerMode === 'year' ? null : 'year')}
      >
        {year}
      </button>
      <div className={styles.sep}>— ◆ —</div>
      <div className={styles.grid}>
        {DAYS.map((d) => (
          <div key={d} className={styles.dow}>{d}</div>
        ))}
        {Array.from({ length: cellCount }, (_, i) => {
          const isPrev = i < firstDay;
          const isNext = i >= firstDay + daysInMonth;
          const dayNum = isPrev
            ? prevDays - firstDay + i + 1
            : isNext
              ? i - firstDay - daysInMonth + 1
              : i - firstDay + 1;
          const isCurrentMonth = !isPrev && !isNext;
          const isToday =
            isCurrentMonth &&
            dayNum === now.getDate() &&
            monthIdx === now.getMonth() &&
            year === now.getFullYear();
          const isSel =
            isCurrentMonth &&
            dayNum === selectedDate;
          const hasEv = isCurrentMonth && eventDays?.has(dayNum);

          let cls = styles.day;
          if (!isCurrentMonth) cls += ' ' + styles.otherMonth;
          if (isToday) cls += ' ' + styles.today;
          if (isSel) cls += ' ' + styles.selected;
          if (hasEv) cls += ' ' + styles.hasEvents;

          return (
            <div
              key={i}
              className={cls}
              onClick={() => {
                if (!isCurrentMonth) return;
                onDateSelect(dayNum === selectedDate ? null : dayNum);
              }}
            >
              <span className={styles.dayNum}>{dayNum}</span>
              {hasEv && <div className={styles.diamond} />}
            </div>
          );
        })}
      </div>

      {pickerMode === 'month' && (
        <div className={styles.picker}>
          <div className={styles.pickerTitle}>Select month</div>
          <div className={styles.pickerGrid}>
            {MONTHS_SHORT.map((m, i) => (
              <button
                key={m}
                className={
                  styles.pickerItem +
                  (i === monthIdx ? ' ' + styles.pickerItemActive : '')
                }
                onClick={() => handleMonthPickerSelect(i)}
              >
                {m}
              </button>
            ))}
          </div>
          <button
            className={styles.pickerClose}
            onClick={() => setPickerMode(null)}
          >
            — close —
          </button>
        </div>
      )}

      {pickerMode === 'year' && (
        <div className={styles.picker}>
          <div className={styles.pickerNav}>
            <button
              className={
                styles.pickerNavBtn +
                (yearRangeStart - 1 < now.getFullYear() - 5 ? ' ' + styles.pickerNavBtnHidden : '')
              }
              onClick={() => setYearRangeStart(yearRangeStart - 12)}
            >
              {'\u2039'}
            </button>
            <span className={styles.pickerRange}>
              {yearRangeStart} – {yearRangeStart + 11}
            </span>
            <button
              className={
                styles.pickerNavBtn +
                (yearRangeStart + 12 > now.getFullYear() + 5 ? ' ' + styles.pickerNavBtnHidden : '')
              }
              onClick={() => setYearRangeStart(yearRangeStart + 12)}
            >
              {'\u203A'}
            </button>
          </div>
          <div className={styles.pickerYearGrid}>
            {Array.from({ length: 12 }, (_, i) => {
              const y = yearRangeStart + i;
              const minYear = now.getFullYear() - 5;
              const maxYear = now.getFullYear() + 5;
              const outOfRange = y < minYear || y > maxYear;
              return (
                <button
                  key={y}
                  className={
                    styles.pickerItem +
                    (y === year ? ' ' + styles.pickerItemActive : '') +
                    (outOfRange ? ' ' + styles.pickerItemDisabled : '')
                  }
                  onClick={() => {
                    if (outOfRange) return;
                    handleYearPickerSelect(y);
                  }}
                >
                  {y}
                </button>
              );
            })}
          </div>
          <button
            className={styles.pickerClose}
            onClick={() => setPickerMode(null)}
          >
            — close —
          </button>
        </div>
      )}
    </div>
  );
}
