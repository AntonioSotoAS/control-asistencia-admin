import type { Driver, DriveStep } from "driver.js";
import {
  crearTour,
  marca as t,
  marcarTutorialVisto as marcarVisto,
  tutorialYaVisto as yaVisto,
} from "@/shared/tutorial/tour";

/**
 * Tutorial guiado (driver.js) del panel de cumplimiento de sesiones.
 * Recorre la pantalla de arriba abajo: indicadores, avance del programa,
 * listado de cumplimiento, agenda, satisfacción y monitor de faltas.
 */

export const TUTORIAL_DASHBOARD_KEY = "sigma-t:tutorial-dashboard:v1";

const PASOS: DriveStep[] = [
  {
    popover: {
      title: "Bienvenido(a) al panel de cumplimiento",
      description:
        "Este panel responde tres preguntas: <b>quiénes ya cumplieron</b> sus sesiones, <b>quiénes están cerca</b> y <b>a quiénes hay que contactar</b>.<br><br>Avance con los botones o las flechas del teclado y salga cuando quiera con <kbd>Esc</kbd>.",
    },
  },
  {
    element: t("dashboard-indicadores"),
    popover: {
      title: "Indicadores principales",
      description:
        "Cada tarjeta es un acceso directo: al pulsarla, el listado de abajo se filtra con ese grupo.<br><br><b>Cumplieron</b> indica además cuántos están pendientes de validar, y <b>Justificaciones por revisar</b> lo lleva a la pestaña Justificaciones de Beneficiarios.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: t("dashboard-avance"),
    popover: {
      title: "Avance total del programa",
      description:
        "Porcentaje de sesiones asistidas sobre las requeridas por todos los beneficiarios. El gráfico agrupa a las personas por tramo de avance (de 0 % a 100 %); pase el cursor sobre una barra para ver el detalle.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: t("dashboard-vistas"),
    popover: {
      title: "Grupos de seguimiento",
      description:
        "<b>Cumplieron</b>: completaron todas sus sesiones.<br><b>Cerca de cumplir</b>: les faltan 2 sesiones o menos.<br><b>En riesgo</b>: tienen faltas sin justificar o les faltan fechas por programar.<br><b>Todos en curso</b> y <b>Sin sesiones</b> completan el padrón.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: t("dashboard-cumplimiento"),
    popover: {
      title: "Listado de cumplimiento",
      description:
        "Ordene pulsando el encabezado de cada columna y busque por nombre, DNI o expediente.<br><br>• El <b>nombre</b> abre Beneficiarios con esa persona ya seleccionada.<br>• <b>Validar</b>, <b>Agendar</b> o <b>Ver hito</b> lo llevan a la pestaña Sesiones, donde se valida el cumplimiento o se asignan más sesiones.<br>• Puede contactar a la persona por WhatsApp o llamada.",
      side: "right",
      align: "start",
    },
  },
  {
    element: t("dashboard-agenda"),
    popover: {
      title: "Agenda de los próximos 7 días",
      description:
        "Sesiones programadas para esta semana, agrupadas por día, con quién ya marcó asistencia. Pulse un nombre para ver sus asistencias.",
      side: "left",
      align: "start",
    },
  },
  {
    element: t("dashboard-satisfaccion"),
    popover: {
      title: "Nivel de satisfacción",
      description:
        "Promedio de las calificaciones que dejan los beneficiarios y porcentaje de satisfechos (4 o 5 estrellas). Con <b>Ver detalle</b> revisa cada respuesta.",
      side: "left",
      align: "end",
    },
  },
  {
    element: t("dashboard-monitor"),
    popover: {
      title: "Monitor de faltas y tardanzas",
      description:
        "Filtre por faltas, tardanzas o <b>sin justificar</b>. Desde cada fila puede <b>registrar la justificación</b> de la inasistencia o abrir la <b>Ficha</b> de contacto del beneficiario.",
      side: "top",
      align: "start",
    },
  },
  {
    element: t("dashboard-actualizar"),
    popover: {
      title: "Datos al día",
      description:
        "Para que el panel cargue rápido, los datos se guardan en el navegador y se renuevan solos cada 5 minutos o al registrar cambios. Use <b>Actualizar datos</b> si necesita ver ahora lo que otros registraron.",
      side: "bottom",
      align: "end",
    },
  },
  {
    element: t("dashboard-tutorial"),
    popover: {
      title: "Fin del recorrido",
      description: "Puede volver a ver este tutorial cuando lo necesite desde este botón.",
      side: "bottom",
      align: "end",
    },
  },
];

export function iniciarTutorialDashboard(onFin?: () => void): Driver {
  const tour = crearTour({ steps: PASOS, onDestroyed: () => onFin?.() });
  tour.drive(0);
  return tour;
}

export const tutorialDashboardVisto = () => yaVisto(TUTORIAL_DASHBOARD_KEY);
export const marcarTutorialDashboardVisto = () => marcarVisto(TUTORIAL_DASHBOARD_KEY);
