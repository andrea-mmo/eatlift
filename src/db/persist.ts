export type PersistState = 'persisted' | 'denied' | 'unsupported';

/**
 * Pide al navegador que no borre los datos de la app por falta de espacio.
 * En iPhone, las apps añadidas a la pantalla de inicio suelen obtenerlo.
 */
export async function requestPersistentStorage(): Promise<PersistState> {
  if (!navigator.storage?.persist) return 'unsupported';
  try {
    if (await navigator.storage.persisted()) return 'persisted';
    return (await navigator.storage.persist()) ? 'persisted' : 'denied';
  } catch {
    return 'unsupported';
  }
}
