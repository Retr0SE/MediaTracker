import { useCallback, useEffect, useMemo, useState } from 'react';
import Cropper, { type Area, type Point } from 'react-easy-crop';
import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';

async function cropImageToFile(imageSrc: string, pixelCrop: Area, fileName: string): Promise<File> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = imageSrc;
  });

  const canvas = document.createElement('canvas');
  const outputSize = Math.min(512, Math.max(pixelCrop.width, pixelCrop.height));
  canvas.width = outputSize;
  canvas.height = outputSize;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Не вдалося ініціалізувати Canvas');

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    outputSize,
    outputSize
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Помилка формування зображення'))),
      'image/jpeg',
      0.9
    );
  });

  const baseName = fileName.replace(/\.[^/.]+$/, '');
  return new File([blob], `${baseName}-cropped.jpg`, { type: 'image/jpeg' });
}

interface AvatarCropModalProps {
  file: File | null;
  isUploading?: boolean;
  onClose: () => void;
  onConfirm: (croppedFile: File) => void;
}

export default function AvatarCropModal({
  file,
  isUploading = false,
  onClose,
  onConfirm,
}: AvatarCropModalProps) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleCropComplete = useCallback((_: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels);
  }, []);

  const handleSave = async () => {
    if (!previewUrl || !croppedAreaPixels || !file) return;
    const croppedFile = await cropImageToFile(previewUrl, croppedAreaPixels, file.name);
    onConfirm(croppedFile);
  };

  return (
    <Modal isOpen={Boolean(file)} onClose={onClose} title="Обрізання аватарки" size="md">
      {previewUrl && (
        <div className="space-y-4">
          <div className="relative h-72 w-full overflow-hidden rounded-xl bg-zinc-950">
            <Cropper
              image={previewUrl}
              crop={crop}
              zoom={zoom}
              aspect={1}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={handleCropComplete}
            />
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="avatar-zoom" className="text-xs font-medium text-gray-600 dark:text-zinc-400">
              Масштаб
            </label>
            <input
              id="avatar-zoom"
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-primary-600"
            />
            <span className="w-10 text-right text-xs text-gray-500 dark:text-zinc-400">
              {zoom.toFixed(1)}x
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={onClose} disabled={isUploading}>
              Скасувати
            </Button>
            <Button variant="primary" onClick={handleSave} isLoading={isUploading}>
              Зберегти аватар
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}