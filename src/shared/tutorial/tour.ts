import { driver, type Config, type Driver } from "driver.js";
import "driver.js/dist/driver.css";
import "./tutorial.css";

/**
 * Base común de los tutoriales guiados (driver.js) de SIGMA-T:
 * mismo tema visual, textos en español y registro de "ya visto" por pantalla.
 */

/** Selector de un elemento marcado con `data-tour="id"`. */
export const marca = (id: string) => `[data-tour="${id}"]`;

/** Primer elemento marcado que exista, en el orden dado (el último sirve de respaldo). */
export const primeraMarca =
  (...ids: string[]) =>
  (): Element =>
    ids.map((id) => document.querySelector(marca(id))).find(Boolean) as Element;

const CONFIG_BASE: Config = {
  animate: true,
  smoothScroll: true,
  showProgress: true,
  progressText: "{{current}} de {{total}}",
  nextBtnText: "Siguiente →",
  prevBtnText: "← Anterior",
  doneBtnText: "Finalizar",
  closeBtnLabel: "Cerrar tutorial",
  popoverClass: "sigma-tour",
  overlayOpacity: 0.62,
  stagePadding: 6,
  stageRadius: 10,
  allowClose: true,
  disableActiveInteraction: true,
  waitForElement: 3000,
  skipMissingElement: false,
};

export function crearTour(config: Config): Driver {
  return driver({ ...CONFIG_BASE, ...config });
}

export function tutorialYaVisto(clave: string): boolean {
  try {
    return localStorage.getItem(clave) === "1";
  } catch {
    return false;
  }
}

export function marcarTutorialVisto(clave: string): void {
  try {
    localStorage.setItem(clave, "1");
  } catch {
    // Sin almacenamiento disponible: el tutorial podrá volver a mostrarse.
  }
}
