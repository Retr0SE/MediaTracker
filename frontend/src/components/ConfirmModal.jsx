import ConfirmDialog from '@/components/common/ConfirmDialog';

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Підтвердження дії',
  confirmText = 'Підтвердити',
  confirmType = 'danger',
  children,
}) {
  return (
    <ConfirmDialog
      isOpen={isOpen}
      onCancel={onClose}
      onConfirm={onConfirm}
      title={title}
      confirmText={confirmText}
      confirmVariant={confirmType === 'danger' ? 'danger' : 'primary'}
    >
      {children}
    </ConfirmDialog>
  );
}