'use client';

import { useState, useRef, useEffect } from 'react';

interface Props {
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
  activePreset: string;
  onPreset: (label: string, from: string, to: string) => void;
}

const PRESETS = [
  { label: 'Today',        getDates: () => { const d = today(); return { from: d, to: d }; } },
  { label: 'Yesterday',    getDates: () => { const d = daysAgo(1); return { from: d, to: d }; } },
  { label: 'Last 7 Days',  getDates: () => ({ from: daysAgo(7), to: today() }) },
  { label: 'Last 30 Days', getDates: () => ({ from: daysAgo(30), to: today() }) },
  { label: 'This Month',   getDates: () => { const n = new Date(); return { from: new Date(n.getFullYear(), n.getMonth(), 1).toISOString().slice(0,10), to: today() }; } },
  { label: 'Custom Range', getDates: () => ({ from: '', to: '' }) },
];

function today() { return new Date().toISOString().slice(0, 10); }
function daysAgo(n: number) { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); }

function fmt(iso: string) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

interface CalendarProps {
  year: number;
  month: number;
  from: string;
  to: string;
  onSelect: (iso: string) => void;
  onPrev?: () => void;
  onNext?: () => void;
  showPrev?: boolean;
  showNext?: boolean;
}

function Calendar({ year, month, from, to, onSelect, onPrev, onNext, showPrev, showNext }: CalendarProps) {
  const days = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const cells: (number | null)[] = Array(firstDay).fill(null);
  for (let i = 1; i <= days; i++) cells.push(i);

  function isoOf(d: number) {
    return `${year}-${String(month + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  }

  function isInRange(d: number) {
    if (!from || !to) return false;
    const iso = isoOf(d);
    return iso > from && iso < to;
  }

  function isStart(d: number) { return isoOf(d) === from; }
  function isEnd(d: number) { return isoOf(d) === to; }

  return (
    <div className="w-56">
      <div className="flex items-center justify-between mb-4">
        {showPrev ? (
          <button onClick={onPrev} className="p-1 hover:bg-slate-100 rounded-full transition-colors">
            <span className="material-symbols-outlined text-lg">chevron_left</span>
          </button>
        ) : <div className="w-6" />}
        <h4 className="text-xs font-black uppercase tracking-widest text-[#151c27]">
          {MONTHS[month]} {year}
        </h4>
        {showNext ? (
          <button onClick={onNext} className="p-1 hover:bg-slate-100 rounded-full transition-colors">
            <span className="material-symbols-outlined text-lg">chevron_right</span>
          </button>
        ) : <div className="w-6" />}
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
        {DAYS.map(d => <span key={d} className="text-[10px] font-mono text-slate-400">{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const start = isStart(d);
          const end = isEnd(d);
          const inRange = isInRange(d);
          return (
            <button
              key={i}
              onClick={() => onSelect(isoOf(d))}
              className={`h-8 w-8 text-[11px] font-bold rounded-lg transition-colors ${
                start || end
                  ? 'bg-[#630ed4] text-white shadow-md'
                  : inRange
                  ? 'bg-violet-50 text-[#630ed4] hover:bg-violet-100'
                  : 'hover:bg-slate-100 text-[#151c27]'
              }`}
            >
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function DateRangePicker({ from, to, onChange, activePreset, onPreset }: Props) {
  const [open, setOpen] = useState(false);
  const [selecting, setSelecting] = useState<'from' | 'to'>('from');
  const [viewYear, setViewYear] = useState(new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(new Date().getMonth());
  // Fixed position for the popup
  const [popupPos, setPopupPos] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  const month2 = viewMonth === 11 ? 0 : viewMonth + 1;
  const year2 = viewMonth === 11 ? viewYear + 1 : viewYear;

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        popupRef.current && !popupRef.current.contains(e.target as Node) &&
        triggerRef.current && !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function openPopup() {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPopupPos({
        top: rect.bottom + window.scrollY + 8,
        left: rect.left + window.scrollX,
      });
    }
    setOpen(v => !v);
  }

  function handleSelect(iso: string) {
    if (selecting === 'from') {
      onChange(iso, '');
      setSelecting('to');
    } else {
      if (iso < from) {
        onChange(iso, from);
      } else {
        onChange(from, iso);
      }
      setSelecting('from');
      setOpen(false);
    }
  }

  function handlePreset(p: typeof PRESETS[0]) {
    if (p.label === 'Custom Range') {
      setSelecting('from');
      return;
    }
    const { from: f, to: t } = p.getDates();
    onChange(f, t);
    onPreset(p.label, f, t);
    setOpen(false);
  }

  const displayValue = from && to
    ? `${fmt(from)} - ${fmt(to)}`
    : from
    ? `${fmt(from)} - ...`
    : '';

  return (
    <>
      {/* Trigger */}
      <div ref={triggerRef} onClick={openPopup} className="relative cursor-pointer">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-400 text-sm">calendar_today</span>
        <input
          readOnly
          value={displayValue}
          placeholder="Start Date - End Date"
          className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs cursor-pointer focus:ring-2 focus:ring-[#630ed433] focus:border-[#630ed4]/40 outline-none pointer-events-none"
        />
      </div>

      {/* Popup — fixed position so it escapes all overflow:hidden parents */}
      {open && (
        <div
          ref={popupRef}
          className="bg-white border border-slate-200 shadow-2xl rounded-2xl flex overflow-hidden"
          style={{
            position: 'fixed',
            top: popupPos.top,
            left: popupPos.left,
            zIndex: 9999,
            animation: 'dpPopupIn 0.25s cubic-bezier(0.4,0,0.2,1)',
          }}
        >
          <style>{`
            @keyframes dpPopupIn {
              from { opacity: 0; transform: scale(0.95) translateY(-4px); }
              to   { opacity: 1; transform: scale(1) translateY(0); }
            }
          `}</style>
          {/* Sidebar presets */}
          <div className="w-36 border-r border-slate-100 bg-slate-50/50 p-3 flex flex-col gap-1">
            {PRESETS.map(p => (
              <button
                key={p.label}
                onClick={() => handlePreset(p)}
                className={`text-left px-3 py-2 text-[11px] font-bold rounded-lg transition-colors ${
                  activePreset === p.label
                    ? 'bg-violet-100 text-violet-700'
                    : 'text-slate-600 hover:bg-violet-50 hover:text-violet-600'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {/* Dual-pane calendars */}
          <div className="p-6 flex gap-8">
            <Calendar
              year={viewYear} month={viewMonth}
              from={from} to={to}
              onSelect={handleSelect}
              onPrev={() => { if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); } else setViewMonth(m => m - 1); }}
              showPrev showNext={false}
            />
            <Calendar
              year={year2} month={month2}
              from={from} to={to}
              onSelect={handleSelect}
              onNext={() => { if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); } else setViewMonth(m => m + 1); }}
              showPrev={false} showNext
            />
          </div>
        </div>
      )}
    </>
  );
}
