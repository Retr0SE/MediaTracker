import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ConfirmDialog from '@/components/common/ConfirmDialog';

test('відкриває діалог і викликає onConfirm при натисканні кнопки підтвердження', async () => {
  const user = userEvent.setup();
  const onConfirm = vi.fn();
  const onCancel = vi.fn();

  render(
    <ConfirmDialog
      isOpen
      title="Видалити тайтл?"
      message="Цю дію неможливо скасувати."
      confirmText="Так, видалити"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );

  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(screen.getByText('Видалити тайтл?')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Так, видалити' }));
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(onCancel).not.toHaveBeenCalled();
});

test('закриває діалог при натисканні клавіші Escape', async () => {
  const user = userEvent.setup();
  const onConfirm = vi.fn();
  const onCancel = vi.fn();

  render(
    <ConfirmDialog
      isOpen
      title="Підтвердження"
      message="Скасувати дію?"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );

  await user.keyboard('{Escape}');
  expect(onCancel).toHaveBeenCalledTimes(1);
});