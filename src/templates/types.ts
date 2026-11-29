import type { FC } from 'react';
import { CURRENCIES, RANGES, TRENDS } from '../lib/data';

export type Cfg = Record<string, any>;

type Base = { when?: (c: Cfg) => boolean };
export type Field = Base &
  (
    | { type: 'section'; label: string }
    | { type: 'text'; key: string; label: string; placeholder?: string }
    | { type: 'number'; key: string; label: string; step?: number; suffix?: string }
    | { type: 'select'; key: string; label: string; options: { value: string; label: string }[] }
    | { type: 'toggle'; key: string; label: string }
    | { type: 'color'; key: string; label: string }
    | { type: 'date'; key: string; label: string }
    | { type: 'range'; key: string; label: string; min: number; max: number; step: number }
    | { type: 'rows'; key: string; label: string; hint?: string; rows?: number }
    | { type: 'seed'; key: string; label: string }
    | { type: 'image'; key: string; label: string; hint?: string; maxW?: number; maxH?: number }
  );

export interface TemplateDef {
  id: string;
  name: string;
  group: string;
  description: string;
  defaults: Cfg;
  fields: Field[];
  Component: FC<{ c: Cfg }>;
  /** Template animates (live view): export captures the current frame. */
  live?: boolean;
}

export const currencyField: Field = { type: 'select', key: 'currency', label: 'Currency', options: CURRENCIES };

export const timeFields = (ranges = RANGES): Field[] => [
  { type: 'section', label: 'Time & shape' },
  { type: 'select', key: 'range', label: 'Date range', options: ranges },
  { type: 'date', key: 'endDate', label: 'End date (blank = today)' },
  { type: 'select', key: 'trend', label: 'Trend shape', options: TRENDS },
  { type: 'range', key: 'noise', label: 'Day-to-day noise', min: 0, max: 0.8, step: 0.05 },
  { type: 'seed', key: 'seed', label: 'Random seed' },
];
