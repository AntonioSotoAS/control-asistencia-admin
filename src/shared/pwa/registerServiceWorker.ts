/**
 * Registro y gestión del Service Worker para la PWA
 * Autor: Antonio Soto
 */
export function registerServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return;
  }

  // En desarrollo el SW cacheaba cada módulo de Vite: la memoria crecía sin
  // límite y la app mostraba código viejo. Se desregistra y se limpia la caché.
  if (!import.meta.env.PROD) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister());
    });
    if ("caches" in window) {
      caches.keys().then((names) => names.forEach((n) => caches.delete(n)));
    }
    return;
  }

  window.addEventListener(
    "load",
    () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((registration) => {
          registration.update().catch(() => undefined);
          registration.addEventListener("updatefound", () => {
            const installingWorker = registration.installing;
            installingWorker?.addEventListener("statechange", () => {
              if (installingWorker.state === "installed" && navigator.serviceWorker.controller) {
                console.info("[PWA] Nueva versión disponible. Se aplicará al recargar.");
              }
            });
          });
        })
        .catch((error) => {
          console.warn("[PWA] Error al registrar el Service Worker:", error);
        });
    },
    { once: true }
  );
}
