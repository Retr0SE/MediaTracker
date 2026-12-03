import { useMemo, useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { uk } from 'react-day-picker/locale';
import 'react-day-picker/style.css';
import type { UserMediaRecord } from '@/services/media.service';
import SearchableSelect from '@/components/common/SearchableSelect';
import Button from '@/components/common/Button';
import { useToast } from '@/contexts/ToastContext';

interface ScheduledWatch {
  id: string;
  dateKey: string; // YYYY-MM-DD
  mediaTitle: string;
  mediaId: number;
}

const STORAGE_KEY = 'kinemio-watch-schedule';

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadSchedule(): ScheduledWatch[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ScheduledWatch[]) : [];
  } catch {
    return [];
  }
}

interface WatchCalendarProps {
  items: UserMediaRecord[];
}

export default function WatchCalendar({ items }: WatchCalendarProps) {
  const { showToast } = useToast();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [schedule, setSchedule] = useState<ScheduledWatch[]>(loadSchedule);
  const [selectedMediaId, setSelectedMediaId] = useState<string>(
    items[0] ? String(items[0].media_item.id) : ''
  );

  const mediaOptions = useMemo(
    () =>
      items.map((item) => ({
        value: String(item.media_item.id),
        label: item.media_item.title,
      })),
    [items]
  );

  const activeDateKey = selectedDate ? toDateKey(selectedDate) : '';
  const dayEvents = schedule.filter((ev) => ev.dateKey === activeDateKey);

  const bookedDates = useMemo(
    () =>
      Array.from(new Set(schedule.map((ev) => ev.dateKey))).map((key) => {
        const [y, m, d] = key.split('-').map(Number);
        return new Date(y, m - 1, d);
      }),
    [schedule]
  );

  const handleSchedule = () => {
    if (!selectedDate) return;
    const chosenId = selectedMediaId || mediaOptions[0]?.value;
    const chosen = items.find((item) => String(item.media_item.id) === chosenId);
    if (!chosen) return;

    const next: ScheduledWatch[] = [
      ...schedule,
      {
        id: crypto.randomUUID(),
        dateKey: toDateKey(selectedDate),
        mediaTitle: chosen.media_item.title,
        mediaId: chosen.media_item.id,
      },
    ];
    setSchedule(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    showToast(`Заплановано «${chosen.media_item.title}» на ${selectedDate.toLocaleDateString('uk-UA')}`, 'success');
  };

  const handleRemove = (id: string) => {
    const next = schedule.filter((ev) => ev.id !== id);
    setSchedule(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[auto_1fr]">
      <div className="flex justify-center rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
        <DayPicker
          mode="single"
          selected={selectedDate}
          onSelect={setSelectedDate}
          locale={uk}
          modifiers={{ scheduled: bookedDates }}
          modifiersClassNames={{
            scheduled: 'font-bold underline decoration-primary-500 decoration-2',
          }}
        />
      </div>

      <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            План на{' '}
            {selectedDate
              ? selectedDate.toLocaleDateString('uk-UA', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })
              : 'обрану дату'}
          </h3>
          <p className="text-xs text-gray-500 dark:text-zinc-400">
            Оберіть дату в календарі та додайте фільм або серіал зі своєї колекції.
          </p>
        </div>

        {mediaOptions.length > 0 ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1">
              <SearchableSelect
                options={mediaOptions}
                value={selectedMediaId || mediaOptions[0].value}
                onChange={setSelectedMediaId}
                placeholder="Знайти тайтл зі списку..."
                ariaLabel="Вибір тайтла для календаря"
              />
            </div>
            <Button variant="primary" onClick={handleSchedule} disabled={!selectedDate}>
              Запланувати
            </Button>
          </div>
        ) : (
          <p className="text-sm text-gray-500 dark:text-zinc-400">
            Спершу додайте хоча б один тайтл до медіатеки.
          </p>
        )}

        <div className="space-y-2 pt-2">
          {dayEvents.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-zinc-400">
              На цю дату ще нічого не заплановано.
            </p>
          ) : (
            dayEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50 px-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-800/50"
              >
                <span className="font-medium text-gray-900 dark:text-white">{ev.mediaTitle}</span>
                <Button size="sm" variant="ghost" onClick={() => handleRemove(ev.id)}>
                  Прибрати
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}