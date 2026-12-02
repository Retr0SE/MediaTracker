import type { ReactNode } from 'react';

export interface FormFieldProps {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export default function FormField({ label, hint, error, children }: FormFieldProps) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {label}
        {hint && <span className="ml-1.5 text-xs font-normal text-gray-400">({hint})</span>}
      </label>
      {children}
      {error && (
        <span role="alert" className="text-xs text-red-500 dark:text-red-400">
          {error}
        </span>
      )}
    </div>
  );
}