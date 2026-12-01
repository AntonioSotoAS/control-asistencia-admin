import { driver, type Driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import "./tutorial.css";

/**
 * Tutorial animado (driver.js) de la pantalla de Beneficiarios para asistentes.
 * Recorre el flujo completo: Padrón → Sesiones → Asistencias → Justificaciones.
 *
 * Cada paso indica en `data.seccion` la pestaña donde vive su elemento; al
 * avanzar o retroceder, el tour cambia de pestaña y espera a que el elemento
 * aparezca antes de resaltarlo.
 */

export type SeccionTour = "padron" | "sesiones" | "asistencias" | "justificaciones";

export const TUTORIAL_VISTO_KEY = "sigma-t:tutorial-beneficiarios:v1";

const t = (id: string) => `[data-tour="${id}"]`;

const PASOS: DriveStep[] = [
  {
    data: { seccion: "padron" },
    popover: {
      title: "Bienvenido(a) al tutorial",
      description:
        "Este recorrido le muestra el flujo completo de trabajo con un beneficiario: <b>registro</b>, <b>asignación de sesiones</b>, <b>control de asistencia</b> y <b>justificaciones</b>.<br><br>Puede avanzar con los botones o con las flechas del teclado, y salir en cualquier momento con <kbd>Esc</kbd>.",
    },
  },
  {
    element: t("agregar-beneficiario"),
    data: { seccion: "padron" },
    popover: {
      title: "Paso 1 · Registrar al beneficiario",
      description:
        "Todo empieza aquí. Registre a la persona con su DNI, expediente y juzgado de origen. El sistema crea también su cuenta de acceso.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: t("pestanas"),
    data: { seccion: "padron" },
    popover: {
      title: "Las cuatro etapas del flujo",
      description:
        "<b>Padrón → Sesiones → Asistencias → Justificaciones</b>. El tutorial recorrerá cada pestaña en ese orden.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: t("indicadores"),
    data: { seccion: "padron" },
    popover: {
      title: "Resumen del padrón",
      description:
        "Total de beneficiarios y cuántos están <b>en curso</b>, en <b>alerta</b> por inasistencias o incumplimiento, y los que <b>cumplen</b>.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: t("filtros"),
    data: { seccion: "padron" },
    popover: {
      title: "Buscar y filtrar",
      description:
        "Ubique rápidamente a un beneficiario por nombre, DNI o expediente, y filtre por estado de seguimiento o de la cuenta.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: t("tabla-padron"),
    data: { seccion: "padron" },
    popover: {
      title: "Padrón y ficha integral",
      description:
        "Cada fila muestra el expediente, el avance de sesiones y el estado de la cuenta. Con <b>Ficha</b> verá el detalle completo y podrá emitir la <b>constancia oficial en PDF</b>.",
      side: "top",
      align: "start",
    },
  },
  {
    element: t("tab-sesiones"),
    data: { seccion: "padron" },
    popover: {
      title: "Paso 2 · Asignar sesiones",
      description:
        "Una vez registrado el beneficiario, defina cuántas sesiones debe cumplir. Pulse <b>Siguiente</b> para abrir esta pestaña.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: t("sesiones-buscar"),
    data: { seccion: "sesiones" },
    popover: {
      title: "Ubicar al beneficiario",
      description: "Busque por nombre, DNI o expediente a la persona a la que asignará sesiones.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: t("sesiones-tabla"),
    data: { seccion: "sesiones" },
    popover: {
      title: "Número de sesiones y fechas",
      description:
        "Con <b>Registrar</b> o <b>Editar</b> indique cuántas sesiones tendrá (de 1 a 30). Con <b>Ver fechas</b> programe el día de cada sesión.<br><br>Las sesiones solo pueden eliminarse si aún no tienen asistencias registradas.",
      side: "top",
      align: "start",
    },
  },
  {
    element: t("tab-asistencias"),
    data: { seccion: "sesiones" },
    popover: {
      title: "Paso 3 · Controlar la asistencia",
      description:
        "Con las sesiones programadas, registre si el beneficiario asistió a cada una. Pulse <b>Siguiente</b> para abrir esta pestaña.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: t("asistencias-modo"),
    data: { seccion: "asistencias" },
    popover: {
      title: "Dos formas de consultar",
      description:
        "<b>Por beneficiario</b> muestra las sesiones de una persona en particular. <b>Todas las sesiones</b> lista las sesiones programadas de todo el padrón.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: t("asistencias-buscar"),
    data: { seccion: "asistencias" },
    popover: {
      title: "Buscar al beneficiario",
      description:
        "Escriba el nombre o DNI y selecciónelo. Verá sus sesiones con su estado y, desde cada una, podrá corregir la fecha o registrar la asistencia.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: t("asistencias-marcar"),
    data: { seccion: "asistencias" },
    popover: {
      title: "Marcar asistencia",
      description:
        "Registre la asistencia a una sesión y adjunte el <b>comprobante o prueba</b> correspondiente.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: t("tab-justificaciones"),
    data: { seccion: "asistencias" },
    popover: {
      title: "Paso 4 · Atender justificaciones",
      description:
        "Si el beneficiario no asiste, puede presentar una justificación. El número junto a la pestaña indica cuántas están pendientes. Pulse <b>Siguiente</b> para abrirla.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: t("justificaciones-registrar"),
    data: { seccion: "justificaciones" },
    popover: {
      title: "Registrar una justificación",
      description:
        "Registre la justificación de una inasistencia junto con su <b>sustento probatorio</b>.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: t("justificaciones-estados"),
    data: { seccion: "justificaciones" },
    popover: {
      title: "Filtrar por estado",
      description:
        "Revise primero las <b>Enviadas</b>. También puede consultar las que están en revisión, aprobadas, observadas o rechazadas.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: t("justificaciones-tabla"),
    data: { seccion: "justificaciones" },
    popover: {
      title: "Revisar y resolver",
      description:
        "Abra cada justificación, revise el sustento y cambie su estado: <b>aprobarla</b>, <b>observarla</b> para que se subsane o <b>rechazarla</b>.",
      side: "top",
      align: "start",
    },
  },
  {
    element: t("tutorial"),
    popover: {
      title: "Fin del recorrido",
      description:
        "Ya conoce el flujo completo. Puede volver a ver este tutorial cuando lo necesite desde este botón.",
      side: "bottom",
      align: "end",
    },
  },
];

interface OpcionesTour {
  /** Pestaña visible en este momento. */
  seccionActual: () => SeccionTour;
  /** Cambia la pestaña de la pantalla. */
  cambiarSeccion: (seccion: SeccionTour) => void;
  /** Se llama al cerrar o terminar el tour. */
  onFin?: () => void;
}

export function crearTutorialBeneficiarios({ seccionActual, cambiarSeccion, onFin }: OpcionesTour): Driver {
  /** Va al paso `indice`, cambiando antes de pestaña si hace falta. */
  const irA = (indice: number) => {
    if (indice < 0) return;
    if (indice >= PASOS.length) {
      tour.destroy();
      return;
    }
    const destino = PASOS[indice].data?.seccion as SeccionTour | undefined;
    if (destino && destino !== seccionActual()) {
      cambiarSeccion(destino);
      // Deja que React pinte la nueva pestaña; waitForElement cubre la carga.
      window.setTimeout(() => tour.moveTo(indice), 80);
      return;
    }
    tour.moveTo(indice);
  };

  // `irA` solo se invoca desde los botones, cuando `tour` ya está creado.
  const tour: Driver = driver({
    steps: PASOS,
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
    onNextClick: () => irA((tour.getActiveIndex() ?? -1) + 1),
    onPrevClick: () => irA((tour.getActiveIndex() ?? 1) - 1),
    onDestroyed: () => onFin?.(),
  });

  return tour;
}

/** Inicia el tour desde el primer paso, situándose antes en el Padrón. */
export function iniciarTutorialBeneficiarios(opciones: OpcionesTour): Driver {
  const tour = crearTutorialBeneficiarios(opciones);
  if (opciones.seccionActual() !== "padron") {
    opciones.cambiarSeccion("padron");
    window.setTimeout(() => tour.drive(0), 120);
  } else {
    tour.drive(0);
  }
  return tour;
}

export function tutorialYaVisto(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_VISTO_KEY) === "1";
  } catch {
    return false;
  }
}

export function marcarTutorialVisto(): void {
  try {
    localStorage.setItem(TUTORIAL_VISTO_KEY, "1");
  } catch {
    // Sin almacenamiento disponible: el tutorial podrá volver a mostrarse.
  }
}
