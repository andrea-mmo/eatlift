/** Reduce una imagen a `max` píxeles en el lado mayor y la devuelve como JPEG. Respeta la orientación EXIF. */
export async function shrinkImage(file: File, max: number, quality = 0.82): Promise<{ blob: Blob; w: number; h: number }> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * sc), h = Math.round(bmp.height * sc);
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  cv.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const blob = await new Promise<Blob | null>((res) => cv.toBlob(res, 'image/jpeg', quality));
  if (!blob) throw new Error('No se pudo convertir la imagen');
  return { blob, w, h };
}
