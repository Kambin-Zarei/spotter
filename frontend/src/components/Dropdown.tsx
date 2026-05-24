import { useState, useRef, useEffect } from 'react';
import styles from './Dropdown.module.css';

interface Option {
  value: string;
  label: string;
}

interface DropdownProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function Dropdown({
  options,
  value,
  onChange,
  placeholder = 'Select',
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const selected = options.find((o) => o.value === value);

  return (
    <div className={styles.dropdown} ref={ref}>
      <button
        className={`${value ? styles.triggerActive : styles.trigger}${open ? ' ' + styles.triggerOpen : ''}`}
        onClick={() => setOpen(!open)}
      >
        {selected ? selected.label : placeholder}
      </button>
      {open && (
        <div className={styles.menu}>
          <div className={styles.separator}>— ◆ —</div>
          {options.map((o) => (
            <div
              key={o.value}
              className={
                o.value === value ? styles.itemActive : styles.item
              }
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
            >
              {o.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
