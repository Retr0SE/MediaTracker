import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@/contexts/ToastContext';
import MyListPage from '@/pages/MyListPage';
import { mediaService, type PaginatedMediaResponse } from '@/services/media.service';

vi.mock('@/services/media.service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/media.service')>();
  return {
    ...actual,
    mediaService: {
      ...actual.mediaService,
      getMyList: vi.fn(),
      deleteMedia: vi.fn(),
      updateMedia: vi.fn(),
    },
  };
});

const pageOneResponse: PaginatedMediaResponse = {
  count: 2,
  next: 'http://localhost:8000/api/my-list/?page=2',
  previous: null,
  results: [
    {
      id: 10,
      status: 'completed',
      score: 9,
      review: 'Чудова атмосфера',
      media_item: {
        id: 1,
        title: 'Dune: Part One',
        media_type: 'movie',
        release_year: 2021,
        genre: 'Sci-Fi, Drama',
      },
    },
  ],
};

const pageTwoResponse: PaginatedMediaResponse = {
  count: 2,
  next: null,
  previous: 'http://localhost:8000/api/my-list/?page=1',
  results: [
    {
      id: 11,
      status: 'planned',
      score: null,
      review: '',
      media_item: {
        id: 2,
        title: 'The Batman',
        media_type: 'movie',
        release_year: 2022,
        genre: 'Action, Crime',
      },
    },
  ],
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter>
          <MyListPage />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

test('відображає тайтли та підтримує пагінацію між сторінками', async () => {
  const user = userEvent.setup();
  vi.mocked(mediaService.getMyList)
    .mockResolvedValueOnce(pageOneResponse)
    .mockResolvedValueOnce(pageTwoResponse);

  renderPage();

  expect(await screen.findByText('Dune: Part One')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: /Далі/i }));

  expect(await screen.findByText('The Batman')).toBeInTheDocument();
  expect(mediaService.getMyList).toHaveBeenLastCalledWith(
    expect.objectContaining({ page: 2 })
  );
});

test('видаляє тайтл після підтвердження в модальному вікні', async () => {
  const user = userEvent.setup();
  vi.mocked(mediaService.getMyList).mockResolvedValue(pageOneResponse);
  vi.mocked(mediaService.deleteMedia).mockResolvedValue(undefined);

  renderPage();

  expect(await screen.findByText('Dune: Part One')).toBeInTheDocument();

  await user.click(screen.getByTitle('Видалити зі списку'));
  await user.click(await screen.findByRole('button', { name: 'Так, видалити' }));

  await waitFor(() => {
    expect(mediaService.deleteMedia).toHaveBeenCalledWith(10);
  });
});