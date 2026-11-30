export function formatDate(iso: string, locale = 'uk-UA'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(date);
}

export function formatDateTime(iso: string, locale = 'uk-UA'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatRuntime(minutes: number | string | null | undefined): string {
  if (minutes === null || minutes === undefined || minutes === '' || minutes === 'N/A') {
    return '—';
  }
  const numeric = typeof minutes === 'number' ? minutes : parseInt(minutes.replace(/\D/g, ''), 10);
  if (Number.isNaN(numeric) || numeric <= 0) return '—';

  const hours = Math.floor(numeric / 60);
  const mins = numeric % 60;
  if (hours === 0) return `${mins} хв`;
  return mins > 0 ? `${hours} год ${mins} хв` : `${hours} год`;
}

export function formatScore(score: number | string | null | undefined): string {
  if (score === null || score === undefined || score === '' || score === 'N/A') {
    return '—';
  }
  const value = typeof score === 'number' ? score : Number(score);
  return Number.isNaN(value) ? '—' : `${value.toFixed(1)} / 10`;
}

export function truncateText(text: string | null | undefined, maxLength = 120): string {
  if (!text) return '';
  return text.length > maxLength ? `${text.slice(0, maxLength).trimEnd()}…` : text;
}