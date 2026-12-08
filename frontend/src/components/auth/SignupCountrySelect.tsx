import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { CountryFlag } from '../CountryFlag';

type CountryOption = readonly [code: string, name: string, prefix: string];

export function SignupCountrySelect({ countries, value, onChange }: {
  countries: readonly CountryOption[];
  value: string;
  onChange: (country: CountryOption) => void;
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);
  const selectedIndex = countries.findIndex(([code]) => code === value);
  const selected = selectedIndex >= 0 ? countries[selectedIndex] : undefined;

  useEffect(() => {
    if (open) optionRefs.current[activeIndex]?.focus();
  }, [open, activeIndex]);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  function closeAndFocusTrigger() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
      setOpen(true);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex(selectedIndex >= 0 ? selectedIndex : countries.length - 1);
      setOpen(true);
    }
  }

  function handleOptionKeyDown(event: KeyboardEvent<HTMLLIElement>, index: number) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? countries.length - 1
        : (index + (event.key === 'ArrowDown' ? 1 : countries.length - 1)) % countries.length;
      setActiveIndex(nextIndex);
      optionRefs.current[nextIndex]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeAndFocusTrigger();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const selectedCountry = countries[index];
      if (selectedCountry) {
        onChange(selectedCountry);
        closeAndFocusTrigger();
      }
    }
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
  }

  return <div ref={rootRef} className="relative" onBlur={handleBlur}>
    <button id="signup-country" ref={triggerRef} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open}
      aria-controls="signup-country-options" aria-required="true" onClick={() => {
        if (!open) setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
        setOpen(value => !value);
      }} onKeyDown={handleTriggerKeyDown}
      className="flex min-h-14 w-full items-center gap-3 rounded-[10px] border border-tech-ice/25 bg-tech-dark px-3.5 text-left text-base text-tech-ice hover:border-tech-ice/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tech-blue">
      {selected ? <><CountryFlag code={selected[0]} /><span className="min-w-0 flex-1 truncate">{selected[1]} ({selected[2]})</span></> : <span className="flex-1 text-tech-ice/55">Chọn quốc gia</span>}
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={`size-4 shrink-0 text-tech-ice/70 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>
        <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
    {open && <ul id="signup-country-options" role="listbox" aria-label="Quốc gia" className="absolute inset-x-0 top-[calc(100%+0.4rem)] z-30 max-h-64 overflow-y-auto rounded-xl border border-tech-ice/20 bg-[#101315] p-1 shadow-2xl">
      {countries.map(([code, name, prefix], index) => <li key={code} ref={node => { optionRefs.current[index] = node; }} role="option" aria-selected={code === value} tabIndex={index === activeIndex ? 0 : -1}
        onFocus={() => setActiveIndex(index)} onKeyDown={event => handleOptionKeyDown(event, index)}
        onClick={() => { onChange(countries[index]!); closeAndFocusTrigger(); }}
        className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm text-tech-ice outline-none transition-colors ${code === value ? 'bg-tech-blue/20' : ''} ${index === activeIndex ? 'bg-tech-ice/10' : 'hover:bg-tech-ice/10'} focus-visible:ring-2 focus-visible:ring-tech-blue`}>
        <CountryFlag code={code} /><span>{name} ({prefix})</span>
      </li>)}
    </ul>}
  </div>;
}
