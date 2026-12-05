import { useRegisterSW } from 'virtual:pwa-register/react';

/** Registra el service worker y avisa cuando hay una versión nueva de la app. */
export function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      // Una app instalada puede pasar días abierta: busca versión nueva al volver a ella.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine) void reg.update().catch(() => {});
      });
    },
  });
  if (!needRefresh) return null;
  return (
    <div className="update-bar" role="status">
      <span>Hay una versión nueva.</span>
      <button className="btn sm pri" type="button" onClick={() => void updateServiceWorker(true)}>Actualizar</button>
      <button className="btn sm" type="button" onClick={() => setNeedRefresh(false)}>Luego</button>
    </div>
  );
}
