// Rutinas copiadas del prototipo (plan-forma.html).
// No cambiar sin revisarlo.
import type { Session } from '../domain/types';

/** sets = series; repMin–repMax = rango; step = salto de peso al progresar (kg). */
export const SESSIONS: Session[] = [
  {
    id: "pecho", name: "Pecho", subtitle: "Pecho, hombros y tríceps", kind: "gym", order: 0,
    exercises: [
      {"id":"p1","name":"Press de banca o inclinado (barra)","sets":4,"repMin":6,"repMax":8,"step":2.5},
      {"id":"p2","name":"Press inclinado con mancuernas o máquina","sets":3,"repMin":8,"repMax":10,"step":2},
      {"id":"p3","name":"Aperturas en polea o pec deck","sets":3,"repMin":12,"repMax":15,"step":2.5},
      {"id":"p4","name":"Elevaciones laterales","sets":4,"repMin":12,"repMax":15,"step":1,"note":"Prioridad: hombro lateral."},
      {"id":"p5","name":"Fondos lastrados","sets":3,"repMin":6,"repMax":8,"step":2.5,"note":"Alternativa: tríceps en polea 3 × 10–12."},
      {"id":"p6","name":"Elevaciones de piernas colgada","sets":3,"repMin":8,"repMax":12,"step":0,"note":"Core. Cuando llegues a 12, añade lastre."},
    ],
  },
  {
    id: "espalda", name: "Espalda", subtitle: "Espalda, bíceps y hombro posterior", kind: "gym", order: 1,
    exercises: [
      {"id":"b1","name":"Dominadas lastradas","sets":4,"repMin":5,"repMax":5,"step":2.5},
      {"id":"b2","name":"Remo con barra o mancuerna","sets":3,"repMin":8,"repMax":10,"step":2.5},
      {"id":"b3","name":"Jalón al pecho, agarre ancho","sets":3,"repMin":10,"repMax":12,"step":2.5,"note":"Prioridad: ancho de dorsal."},
      {"id":"b4","name":"Remo en polea baja","sets":3,"repMin":10,"repMax":12,"step":2.5},
      {"id":"b5","name":"Face pulls","sets":3,"repMin":15,"repMax":15,"step":2.5,"note":"Compensa la postura de escalada y escritorio."},
      {"id":"b6","name":"Pájaros","sets":3,"repMin":12,"repMax":15,"step":1},
      {"id":"b7","name":"Curl de bíceps","sets":2,"repMin":10,"repMax":12,"step":1},
    ],
  },
  {
    id: "gluteos", name: "Glúteos", subtitle: "Glúteo y core", kind: "gym", order: 2,
    exercises: [
      {"id":"g1","name":"Hip thrust","sets":4,"repMin":6,"repMax":10,"step":5,"note":"Pausa de 1 s arriba."},
      {"id":"g2","name":"Peso muerto a una pierna (pierna atrás)","sets":3,"repMin":8,"repMax":10,"step":2,"note":"Cada pierna."},
      {"id":"g3","name":"Kickback de glúteo","sets":3,"repMin":12,"repMax":15,"step":2.5,"note":"Cada pierna."},
      {"id":"g4","name":"Abducción inclinada","sets":3,"repMin":15,"repMax":20,"step":2.5,"note":"Última serie hasta el fallo."},
      {"id":"g5","name":"Cable crunch","sets":3,"repMin":10,"repMax":12,"step":2.5,"note":"Core."},
      {"id":"g6","name":"Rueda abdominal o plancha","sets":3,"repMin":8,"repMax":10,"step":0,"note":"8–10 repeticiones, o 30–45 s en plancha."},
      {"id":"g7","name":"Sentadilla búlgara","sets":3,"repMin":8,"repMax":10,"step":2,"note":"Cada pierna.","optional":true},
    ],
  },
  {
    id: "escalada", name: "Escalada", subtitle: "Sesión de escalada", kind: "climb", order: 3,
    exercises: [
    ],
  },
  {
    id: "descanso", name: "Descanso", subtitle: "Día de descanso", kind: "rest", order: 4,
    exercises: [
    ],
  },
];
