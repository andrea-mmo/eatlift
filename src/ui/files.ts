export type SaveResult = 'saved' | 'cancelled';

/**
 * Entrega un archivo a la persona: hoja de compartir en el móvil («Guardar en Archivos»)
 * o descarga normal donde no se puede compartir. Debe llamarse desde un toque.
 */
export async function saveFile(blob: Blob, name: string): Promise<SaveResult> {
  const file = new File([blob], name, { type: blob.type });
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'saved';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      // Si compartir falla por otra razón, se intenta la descarga.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return 'saved';
}
