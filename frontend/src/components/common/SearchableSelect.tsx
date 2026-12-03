import { useState } from 'react';
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
} from '@headlessui/react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface SearchableSelectProps<T extends string> {
  options: SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  placeholder?: string;
  ariaLabel?: string;
}

export default function SearchableSelect<T extends string>({
  options,
  value,
  onChange,
  placeholder = 'Пошук...',
  ariaLabel = 'Вибір значення',
}: SearchableSelectProps<T>) {
  const [query, setQuery] = useState('');

  const selected = options.find((opt) => opt.value === value) ?? options[0] ?? null;

  const filtered =
    query.trim() === ''
      ? options
      : options.filter((opt) => opt.label.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <Combobox
      value={selected}
      onChange={(opt) => {
        if (opt) onChange(opt.value);
      }}
      onClose={() => setQuery('')}
    >
      <div className="relative min-w-52">
        <ComboboxInput
          aria-label={ariaLabel}
          placeholder={placeholder}
          displayValue={(opt: SelectOption<T> | null) => opt?.label ?? ''}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-xl border border-gray-300 bg-white py-2 pr-9 pl-3.5 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        />
        <ComboboxButton
          aria-label="Відкрити список"
          className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 dark:text-zinc-400"
        >
          ▾
        </ComboboxButton>

        <ComboboxOptions
          anchor="bottom start"
          transition
          className="z-50 mt-1 max-h-60 w-[var(--input-width)] overflow-auto rounded-xl border border-gray-200 bg-white p-1 text-sm shadow-lg transition duration-150 ease-out data-closed:opacity-0 dark:border-zinc-800 dark:bg-zinc-900"
        >
          {filtered.length === 0 ? (
            <div className="px-3 py-2 text-xs text-gray-500 dark:text-zinc-400">
              Нічого не знайдено
            </div>
          ) : (
            filtered.map((opt) => (
              <ComboboxOption
                key={opt.value}
                value={opt}
                className="cursor-pointer rounded-lg px-3 py-2 text-gray-800 select-none data-focus:bg-primary-50 data-focus:text-primary-700 data-selected:font-semibold dark:text-zinc-200 dark:data-focus:bg-primary-950/50 dark:data-focus:text-primary-300"
              >
                {opt.label}
              </ComboboxOption>
            ))
          )}
        </ComboboxOptions>
      </div>
    </Combobox>
  );
}