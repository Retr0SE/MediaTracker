import type { ReactNode } from 'react';

export interface CardProps {
  title?: string;
  subtitle?: string;
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
}

export default function Card({ title, subtitle, footer, className = '', children }: CardProps) {
  return (
    <section
      className={`rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-colors dark:border-gray-800 dark:bg-gray-900 ${className}`}
    >
      {(title || subtitle) && (
        <div className="mb-4">
          {title && (
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
          )}
          {subtitle && (
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
          )}
        </div>
      )}
      <div>{children}</div>
      {footer && (
        <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">{footer}</div>
      )}
    </section>
  );
}