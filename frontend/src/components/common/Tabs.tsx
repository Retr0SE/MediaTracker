import type { ReactNode } from 'react';
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from '@headlessui/react';

export interface TabItem {
  id: string;
  label: string;
  badge?: string | number;
  content: ReactNode;
}

interface TabsProps {
  items: TabItem[];
  defaultIndex?: number;
}

export default function Tabs({ items, defaultIndex = 0 }: TabsProps) {
  return (
    <TabGroup defaultIndex={defaultIndex}>
      <TabList className="flex flex-wrap gap-2 border-b border-gray-200 pb-3 dark:border-zinc-800">
        {items.map((item) => (
          <Tab
            key={item.id}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-none data-selected:bg-primary-600 data-selected:text-white dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
          >
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="rounded-full bg-black/10 px-2 py-0.5 text-xs dark:bg-white/10">
                {item.badge}
              </span>
            )}
          </Tab>
        ))}
      </TabList>

      <TabPanels className="mt-5">
        {items.map((item) => (
          <TabPanel key={item.id} className="focus:outline-none">
            {item.content}
          </TabPanel>
        ))}
      </TabPanels>
    </TabGroup>
  );
}