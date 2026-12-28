/* ==========================================================================
   Mi Plan — Intelligent Personalization Engine
   Generates 100% tailored Nutrition, Workouts (with Injury/Medical Filters),
   Venezuelan/Custom Shopping Lists & Beginner Diagnostic Summary.
   ========================================================================== */

(function (global) {
  'use strict';

  const EXERCISE_SVGS = {
    incline_press: `<svg viewBox="0 0 64 64" fill="none"><path stroke="#525b6e" stroke-width="2.2" stroke-linecap="round" d="M12 48 L36 32 L52 32"/><circle cx="24" cy="22" r="5" stroke="#FACC15" stroke-width="2.6"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M24 28 L34 38 M28 31 L42 18 M38 14 L46 22"/></svg>`,
    lat_pulldown: `<svg viewBox="0 0 64 64" fill="none"><path stroke="#525b6e" stroke-width="2.2" stroke-linecap="round" d="M16 10 H48 M32 10 V20"/><circle cx="32" cy="28" r="5" stroke="#FACC15" stroke-width="2.6"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M20 20 H44 M20 20 L26 34 M44 20 L38 34 M32 33 V50"/></svg>`,
    lateral_raise: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="18" r="5" stroke="#FACC15" stroke-width="2.6"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M32 24 V46 M10 28 L32 28 L54 28 M26 54 L32 46 L38 54"/><circle cx="10" cy="28" r="3.5" fill="#FDE047"/><circle cx="54" cy="28" r="3.5" fill="#FDE047"/></svg>`,
    seated_row: `<svg viewBox="0 0 64 64" fill="none"><path stroke="#525b6e" stroke-width="2.2" stroke-linecap="round" d="M10 34 H24"/><circle cx="44" cy="20" r="5" stroke="#FACC15" stroke-width="2.6"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M44 26 V44 L24 44 M44 30 L24 34 M34 32 L38 38"/></svg>`,
    cable_arms: `<svg viewBox="0 0 64 64" fill="none"><path stroke="#525b6e" stroke-width="2.2" stroke-linecap="round" d="M22 10 V24"/><circle cx="40" cy="18" r="5" stroke="#FACC15" stroke-width="2.6"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M40 24 V48 M40 28 L30 34 L22 44 M22 24 L22 44"/></svg>`,
    leg_curl: `<svg viewBox="0 0 64 64" fill="none"><path stroke="#525b6e" stroke-width="2.2" stroke-linecap="round" d="M14 40 H36"/><circle cx="22" cy="18" r="5" stroke="#FACC15" stroke-width="2.6"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M22 24 V38 H38 L34 52"/><circle cx="38" cy="38" r="3.5" fill="#34D399"/></svg>`,
    leg_press: `<svg viewBox="0 0 64 64" fill="none"><path stroke="#525b6e" stroke-width="2.2" stroke-linecap="round" d="M46 12 L54 28"/><circle cx="18" cy="38" r="5" stroke="#FACC15" stroke-width="2.6"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M22 42 L34 46 L40 30 L50 22"/><circle cx="40" cy="30" r="3.5" fill="#34D399"/></svg>`,
    hip_machine: `<svg viewBox="0 0 64 64" fill="none"><path stroke="#525b6e" stroke-width="2.2" stroke-linecap="round" d="M10 38 H22 V52"/><circle cx="18" cy="26" r="5" stroke="#FACC15" stroke-width="2.6"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M22 30 L38 26 L48 36 L48 52"/></svg>`,
    leg_extension: `<svg viewBox="0 0 64 64" fill="none"><path stroke="#525b6e" stroke-width="2.2" stroke-linecap="round" d="M16 40 H34"/><circle cx="22" cy="18" r="5" stroke="#FACC15" stroke-width="2.6"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M22 24 V38 H36 L50 32"/><circle cx="36" cy="38" r="3.5" fill="#34D399"/></svg>`,
    calf_raise: `<svg viewBox="0 0 64 64" fill="none"><path stroke="#525b6e" stroke-width="2.2" stroke-linecap="round" d="M20 52 H44"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M32 12 V38 L38 46 H28"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M46 28 L50 20 L54 28"/></svg>`,
    plank_core: `<svg viewBox="0 0 64 64" fill="none"><circle cx="16" cy="30" r="5" stroke="#FACC15" stroke-width="2.6"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M21 32 L46 34 L54 44 M24 33 L24 44 H18"/><path stroke="#525b6e" stroke-width="2.2" stroke-linecap="round" d="M10 46 H56"/></svg>`,
    rdl: `<svg viewBox="0 0 64 64" fill="none"><circle cx="44" cy="22" r="5" stroke="#FACC15" stroke-width="2.6"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M40 26 L26 32 L26 52 M36 28 L36 46"/><rect x="31" y="45" width="10" height="4" rx="2" fill="#FDE047"/></svg>`,
    cardio_z2: `<svg viewBox="0 0 64 64" fill="none"><path stroke="#525b6e" stroke-width="2.2" stroke-linecap="round" d="M12 48 L52 38"/><circle cx="30" cy="16" r="5" stroke="#FACC15" stroke-width="2.6"/><path stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M30 22 L28 34 L20 44 M28 34 L38 42 M24 26 L36 28"/></svg>`
  };

  /* ---------------- Curated Exercise Catalog (Gym / Dumbbells / Home + Injury Safe) ---------------- */
  const EX_CATALOG = {
    // CHEST / PUSH
    push_incline_gym: {
      svgKey: 'incline_press', isCardio: false,
      planA: {
        name: 'Press Inclinado en Máquina', sets: 3, reps: '10-12', restSec: 90,
        cue: 'Escápulas atrás, codos a 45° (no abiertos en T). Bajada controlada en 3s.',
        steps: ['Ajusta el asiento para que los agarres queden a la altura de tu pecho superior.', 'Apoya bien la espalda, saca pecho y mantén codos en diagonal (45°).', 'Empuja fluido sin chocar pesas y baja lento contando 3 segundos.'],
        avoid: 'No despegues los hombros del respaldo ni abras los codos a 90°.',
        youtubeQuery: 'press inclinado en maquina tecnica correcta gimnasio'
      },
      planB: {
        name: 'Press inclinado con mancuernas (30°)', sets: 3, reps: '10-12', restSec: 90,
        cue: 'Banco inclinado a 30°, pies firmes en el piso, baja en 3s con codos a 45°.',
        steps: ['Inclina el banco a ~30° y apoya pies firmes.', 'Sube mancuernas sobre el pecho sin golpearlas.', 'Baja despacio en 3 segundos cuidando los hombros.'],
        avoid: 'No inclines el banco más de 45°.',
        youtubeQuery: 'press inclinado con mancuernas 30 grados tecnica correcta'
      }
    },
    push_flat_gym: {
      svgKey: 'incline_press', isCardio: false,
      planA: {
        name: 'Press de Pecho en Máquina', sets: 3, reps: '10-12', restSec: 90,
        cue: 'Asiento a mitad del pecho, empuje fluido sin despegar hombros.',
        steps: ['Ajusta el asiento para que las manos queden en la línea media del pecho.', 'Junta omóplatos atrás y empuja sin bloquear los codos al 100%.', 'Vuelve lento en 3 segundos.'],
        avoid: 'No encojas los hombros hacia las orejas.',
        youtubeQuery: 'press de pecho en maquina tecnica correcta'
      },
      planB: {
        name: 'Peck Deck (Aperturas en máquina)', sets: 3, reps: '12-15', restSec: 60,
        cue: 'Codos apenas doblados como abrazando un árbol; cierra 1s y abre controlado.',
        steps: ['Apoya espalda firme y toma agarres a altura del pecho.', 'Junta al frente apretando el pecho 1 segundo.', 'Abre lento hasta sentir un estiramiento cómodo.'],
        avoid: 'No dejes que los brazos se vayan demasiado atrás.',
        youtubeQuery: 'peck deck aperturas en maquina pecho tecnica'
      }
    },
    push_home: {
      svgKey: 'incline_press', isCardio: false,
      planA: {
        name: 'Flexiones Inclinadas (en mesa o sofá firme)', sets: 3, reps: '10-12', restSec: 60,
        cue: 'Cuerpo recto como tabla, codos a 45° del torso, baja el pecho hacia el apoyo.',
        steps: ['Apoya las manos en una superficie firme y elevada (mesa resistente o borde de cama).', 'Aprieta abdomen y glúteos para mantener espalda recta.', 'Baja lento en 2–3s y empuja hacia arriba.'],
        avoid: 'No dejes colgar la cadera ni abras los codos hacia afuera.',
        youtubeQuery: 'flexiones inclinadas principiantes tecnica correcta'
      },
      planB: {
        name: 'Press de pecho en el piso con mancuernas/botellas', sets: 3, reps: '12-15', restSec: 60,
        cue: 'Acostado boca arriba con rodillas dobladas, empuja al techo y baja hasta tocar codos en el piso.',
        steps: ['Acuéstate en colchoneta con pies apoyados.', 'Sube el peso al centro del pecho y baja en 3 segundos hasta apoyar suave los codos.', 'Empuja de nuevo arriba sin golpear.'],
        avoid: 'No arquees excesivamente la espalda baja.',
        youtubeQuery: 'floor press mancuernas pecho en casa tecnica'
      }
    },

    // BACK / PULL
    pull_vertical_gym: {
      svgKey: 'lat_pulldown', isCardio: false,
      planA: {
        name: 'Jalón al Pecho (Agarre Neutro/Medio)', sets: 3, reps: '10-12', restSec: 90,
        cue: 'Lleva codos hacia las caderas, pecho alto, sin balancear el torso.',
        steps: ['Ajusta el cojín firme sobre tus muslos y agarra al ancho de hombros.', 'Saca el pecho y jala hacia tu clavícula llevando codos hacia abajo.', 'Sube controlado hasta estirar brazos sin soltar la tensión.'],
        avoid: 'No te tires hacia atrás con la espalda baja.',
        youtubeQuery: 'jalon al pecho agarre neutro tecnica correcta'
      },
      planB: {
        name: 'Máquina Lat Pulldown Convergente', sets: 3, reps: '10-12', restSec: 90,
        cue: 'Pecho firme arriba, jala llevando codos hacia la cintura y controla la subida.',
        steps: ['Ajusta el asiento para alcanzar los agarres con brazos estirados.', 'Jala abajo apretando espalda 1 segundo.', 'Regresa arriba en 3 segundos.'],
        avoid: 'No subas los hombros hacia las orejas.',
        youtubeQuery: 'maquina lat pulldown convergente espalda tecnica'
      }
    },
    pull_row_gym: {
      svgKey: 'seated_row', isCardio: false,
      planA: {
        name: 'Remo en Máquina Pecho Apoyado', sets: 3, reps: '10-12', restSec: 90,
        cue: 'Pecho pegado al soporte (protege espalda baja). Aprieta omóplatos 1s atrás.',
        steps: ['Apoya el pecho firmemente contra el cojín delantero.', 'Jala los agarres hacia atrás como apretando un lápiz entre tus omóplatos.', 'Pausa 1 segundo y regresa despacio.'],
        avoid: 'No despegues el pecho ni encojas el cuello.',
        youtubeQuery: 'remo en maquina pecho apoyado espalda tecnica'
      },
      planB: {
        name: 'Remo Sentado en Polea Baja (Agarre V)', sets: 3, reps: '10-12', restSec: 90,
        cue: 'Espalda derecha, lleva el agarre hacia tu ombligo y controla el regreso.',
        steps: ['Pies firmes, rodillas ligeramente dobladas y espalda recta.', 'Jala el agarre al ombligo pegando codos al torso.', 'Estira lento al frente sin encorvarte.'],
        avoid: 'No redondees la espalda baja ni te balancees.',
        youtubeQuery: 'remo sentado polea baja agarre cerrado tecnica'
      }
    },
    pull_home: {
      svgKey: 'seated_row', isCardio: false,
      planA: {
        name: 'Remo a Una Mano Apoyado en Silla/Banco', sets: 3, reps: '12/lado', restSec: 60,
        cue: 'Apoya mano y rodilla contraria firme (protege lumbar), jala la mancuerna/mochila hacia tu cadera.',
        steps: ['Apoya una mano firme en una silla o cama con espalda recta.', 'Jala el peso hacia tu cadera pegando el codo al cuerpo.', 'Baja lento en 2–3 segundos y luego cambia de brazo.'],
        avoid: 'No gires el tronco para levantar más peso.',
        youtubeQuery: 'remo con mancuerna a una mano tecnica correcta'
      },
      planB: {
        name: 'Remo con Banda Elástica Sentado (o Toalla en Puerta)', sets: 3, reps: '15', restSec: 60,
        cue: 'Espalda erguida, jala llevando codos atrás y sostén 1 segundo apretando espalda.',
        steps: ['Pasa la banda por tus pies sentado con piernas estiradas.', 'Jala hacia el ombligo sacando el pecho.', 'Regresa controlado.'],
        avoid: 'No encorves los hombros.',
        youtubeQuery: 'remo sentado con banda elastica espalda en casa'
      }
    },

    // SHOULDERS & POSTURE
    shoulder_lat_gym: {
      svgKey: 'lateral_raise', isCardio: false,
      planA: {
        name: 'Elevaciones Laterales en Máquina o Polea', sets: 3, reps: '12-15', restSec: 60,
        cue: 'Peso moderado, sube hasta altura del hombro sin encoger trapecio.',
        steps: ['Elige una carga ligera-moderada sin usar impulso.', 'Eleva hacia los lados hasta alinear codos con hombros.', 'Baja lento en 2–3 segundos.'],
        avoid: 'No subas más arriba de los hombros ni encojas el cuello.',
        youtubeQuery: 'elevaciones laterales maquina hombro tecnica correcta'
      },
      planB: {
        name: 'Elevaciones Laterales con Mancuernas Sentado', sets: 3, reps: '12-15', restSec: 60,
        cue: 'Sentado recto para cero impulso; sube a altura de hombros y baja despacio.',
        steps: ['Siéntate derecho con mancuernas ligeras a los lados.', 'Sube hacia afuera con codos apenas flexionados.', 'Baja controlando el peso.'],
        avoid: 'No balancees la espalda.',
        youtubeQuery: 'elevaciones laterales con mancuernas sentado tecnica'
      }
    },
    posture_facepull_gym: {
      svgKey: 'seated_row', isCardio: false,
      planA: {
        name: 'Face Pull en Polea Alta con Cuerda', sets: 3, reps: '15', restSec: 60,
        cue: 'Peso ligero, jala hacia la frente separando manos. Clave para postura y salud de hombros.',
        steps: ['Polea a altura de tu cara con cuerda, da dos pasos atrás.', 'Jala hacia la frente separando las manos con codos altos.', 'Aprieta 1 segundo la parte trasera del hombro y vuelve lento.'],
        avoid: 'No uses tanto peso que te obligue a inclinarte atrás.',
        youtubeQuery: 'face pull en polea con cuerda tecnica correcta'
      },
      planB: {
        name: 'Peck Deck Invertido (Hombro Posterior)', sets: 3, reps: '12-15', restSec: 60,
        cue: 'Pecho apoyado en respaldo, abre brazos atrás con control sin arquear espalda.',
        steps: ['Siéntate mirando al respaldo y toma agarres al frente.', 'Abre los brazos hacia atrás desde la parte posterior del hombro.', 'Pausa 1s y cierra despacio.'],
        avoid: 'No encojas el cuello.',
        youtubeQuery: 'peck deck invertido hombro posterior tecnica correcta'
      }
    },
    shoulder_home: {
      svgKey: 'lateral_raise', isCardio: false,
      planA: {
        name: 'Elevaciones Laterales + Pájaros (Mancuernas/Botellas)', sets: 3, reps: '12-15', restSec: 60,
        cue: 'Peso ligero, sube a los costados hasta altura del hombro sin encoger el cuello.',
        steps: ['De pie o sentado derecho con peso ligero en cada mano.', 'Sube los brazos hacia afuera con codos suaves.', 'Baja en 3 segundos controlando todo el recorrido.'],
        avoid: 'No uses peso excesivo que te haga balancear.',
        youtubeQuery: 'elevaciones laterales hombros en casa principiantes'
      },
      planB: {
        name: 'Ángeles de Pared (Movilidad y Hombro Posterior)', sets: 3, reps: '12', restSec: 45,
        cue: 'Espalda y brazos pegados a la pared, desliza arriba y abajo lento. Ideal para hombros sensibles.',
        steps: ['Apoya glúteos, espalda y cabeza contra una pared.', 'Sube y baja los brazos lentamente como formando una W y una Y.', 'Mantén respiración fluida.'],
        avoid: 'No despegues la espalda baja de la pared.',
        youtubeQuery: 'wall angels ejercicio postura hombros tecnica'
      }
    },

    // ARMS (ELBOW SAFE)
    arms_triceps_gym: {
      svgKey: 'cable_arms', isCardio: false,
      planA: {
        name: 'Extensión de Tríceps en Polea con Cuerda', sets: 3, reps: '12-15', restSec: 60,
        cue: 'Agarre neutro (protege codos), codos fijos pegados a las costillas.',
        steps: ['Coloca la polea arriba con cuerda y pega codos a tu torso.', 'Empuja hacia abajo separando suavemente las puntas al final.', 'Sube solo doblando el codo hasta 90°.'],
        avoid: 'No separes los codos del cuerpo.',
        youtubeQuery: 'extension de triceps en polea con cuerda tecnica correcta'
      },
      planB: {
        name: 'Extensión de Tríceps en Polea Barra V', sets: 3, reps: '12-15', restSec: 60,
        cue: 'Muñecas firmes, codos pegados a costillas, empuja abajo con control.',
        steps: ['Sujeta barra V con codos pegados.', 'Extiende abajo apretando la parte trasera del brazo.', 'Regresa hasta 90° sin mover hombros.'],
        avoid: 'No dejes que los codos se vayan adelante.',
        youtubeQuery: 'extension triceps polea barra v tecnica correcta'
      }
    },
    arms_superset_gym: {
      svgKey: 'cable_arms', isCardio: false,
      planA: {
        name: 'Bíceps en Polea + Tríceps Cuerda (Superserie)', sets: 3, reps: '12-15', restSec: 60,
        cue: 'Haz bíceps controlado, pausa 30s, haz tríceps y descansa 60s. Cuida codos.',
        steps: ['Haz 12–15 reps de curl en polea baja sin balancear el cuerpo.', 'Descansa 30s y haz 12–15 reps de tríceps con cuerda.', 'Marca la serie y descansa 60s.'],
        avoid: 'No balancees la espalda en bíceps.',
        youtubeQuery: 'curl biceps polea baja tecnica correcta'
      },
      planB: {
        name: 'Curl Martillo Mancuernas + Tríceps Barra V', sets: 3, reps: '12-15', restSec: 60,
        cue: 'Agarre neutro (martillo) protege codos y antebrazos.',
        steps: ['Sube las mancuernas con pulgares hacia arriba y codos fijos.', 'Pausa 30s y pasa a tríceps en polea.', 'Descansa 60s al terminar la pareja.'],
        avoid: 'No muevas los hombros al subir.',
        youtubeQuery: 'curl martillo mancuernas tecnica correcta'
      }
    },
    arms_home: {
      svgKey: 'cable_arms', isCardio: false,
      planA: {
        name: 'Curl Martillo + Patada de Tríceps (Mancuernas/Botellas)', sets: 3, reps: '12-15', restSec: 60,
        cue: 'Codos pegados al torso todo el tiempo, movimiento limpio sin impulso.',
        steps: ['Haz 12–15 curls con pulgares arriba (agarre neutro).', 'Inclina el torso firme y extiende los brazos atrás 12–15 veces.', 'Descansa 60 segundos.'],
        avoid: 'No balancees los codos.',
        youtubeQuery: 'biceps y triceps con mancuernas en casa principiantes'
      },
      planB: {
        name: 'Fondos Suaves en Silla + Curl con Banda', sets: 3, reps: '10-12', restSec: 60,
        cue: 'Baja cortito y controlado sin molestar hombros.',
        steps: ['Apoya manos en una silla firme con rodillas dobladas.', 'Baja unos centímetros doblando codos atrás y vuelve a subir.', 'Combina con curl de bíceps.'],
        avoid: 'No bajes demasiado si sientes tensión delante del hombro.',
        youtubeQuery: 'fondos en silla triceps tecnica correcta'
      }
    },

    // LEGS — POSTERIOR & KNEE SAFE
    leg_curl_gym: {
      svgKey: 'leg_curl', isCardio: false,
      planA: {
        name: 'Curl Femoral Sentado en Máquina', sets: 3, reps: '12-15', restSec: 90,
        cue: 'Primero en día de pierna: bombea parte trasera del muslo y estabiliza la rodilla. Bajada 3s.',
        steps: ['Ajusta el rodillo sobre tus tobillos y baja firme el soporte sobre tus muslos.', 'Lleva los talones debajo del asiento con control.', 'Regresa en 3 segundos sin chocar las pesas.'],
        avoid: 'No despegues la cadera del asiento.',
        youtubeQuery: 'curl femoral sentado en maquina tecnica correcta'
      },
      planB: {
        name: 'Curl Femoral Acostado en Máquina', sets: 3, reps: '12-15', restSec: 90,
        cue: 'Cadera pegada al banco todo el tiempo; sube talones y baja en 3s.',
        steps: ['Acuéstate boca abajo con rodillas justo al borde del banco.', 'Sube talones hacia glúteos manteniendo pelvis pegada.', 'Baja en 3 segundos.'],
        avoid: 'No levantes la cadera al subir el peso.',
        youtubeQuery: 'curl femoral acostado en maquina tecnica correcta'
      }
    },
    leg_press_gym: {
      svgKey: 'leg_press', isCardio: false,
      planA: {
        name: 'Prensa de Piernas (Pies Medio-Altos)', sets: 3, reps: '10-12', restSec: 90,
        cue: 'Pies medio-altos (protege rodillas y activa glúteos), baja en 3s, NO bloquees rodillas arriba.',
        steps: ['Apoya pies en la mitad superior de la plataforma al ancho de tus hombros.', 'Baja lento en 3 segundos sin despegar la espalda baja del respaldo.', 'Empuja con toda la planta frenando un poco antes de estirar por completo las rodillas.'],
        avoid: 'NUNCA trabes las rodillas al 100% arriba.',
        youtubeQuery: 'prensa de piernas 45 grados tecnica correcta rodilla segura'
      },
      planB: {
        name: 'Prensa Horizontal o Sentadilla en Smith', sets: 3, reps: '10-12', restSec: 90,
        cue: 'Bajada lenta de 3s en rango libre de dolor, sin rebotes.',
        steps: ['Ajusta el asiento cómodo y apoya espalda completa.', 'Empuja de forma controlada sin bloquear rodillas.', 'Regresa lento en 3 segundos.'],
        avoid: 'No dejes que las rodillas se junten hacia adentro.',
        youtubeQuery: 'prensa horizontal piernas tecnica correcta'
      }
    },
    leg_hip_thrust_gym: {
      svgKey: 'hip_machine', isCardio: false,
      planA: {
        name: 'Máquina de Hip Thrust (Puente de Glúteo)', sets: 3, reps: '10-12', restSec: 90,
        cue: 'Empuja con talones, barbilla abajo, pausa 1s arriba apretando glúteos. Cero estrés en espalda.',
        steps: ['Apoya espalda alta en el banco y ajusta el cinturón en tu cadera.', 'Mira hacia adelante y sube la cadera empujando con talones.', 'Aprieta glúteos 1 segundo arriba y baja controlado.'],
        avoid: 'No eches la cabeza atrás ni arquees la espalda baja.',
        youtubeQuery: 'hip thrust en maquina tecnica correcta gluteos'
      },
      planB: {
        name: 'Patada de Glúteo en Máquina o Polea', sets: 3, reps: '12/lado', restSec: 60,
        cue: 'Torso firme, empuja atrás apretando el glúteo 1 segundo sin doblar lumbar.',
        steps: ['Apoya bien las manos o pecho para no balancearte.', 'Empuja la pierna atrás alineada con tu cuerpo.', 'Regresa lento y cambia de lado.'],
        avoid: 'No lances la pierna con impulso.',
        youtubeQuery: 'patada de gluteo en maquina tecnica correcta'
      }
    },
    leg_rdl_gym: {
      svgKey: 'rdl', isCardio: false,
      planA: {
        name: 'Peso Muerto Rumano (Mancuernas o Smith)', sets: 3, reps: '10-12', restSec: 90,
        cue: 'Rodillas apenas dobladas y fijas, cadera hacia atrás hasta estirar parte trasera del muslo.',
        steps: ['Párate firme con pies al ancho de caderas y pecho alto.', 'Empuja la cadera hacia atrás bajando el peso pegado a tus piernas.', 'Al sentir estiramiento atrás del muslo, sube apretando glúteos.'],
        avoid: 'No encorves la espalda ni bajes hasta el suelo si pierdes postura.',
        youtubeQuery: 'peso muerto rumano mancuernas tecnica correcta principiantes'
      },
      planB: {
        name: 'Curl Femoral Acostado (Seguro para Lumbar)', sets: 3, reps: '12', restSec: 90,
        cue: 'Alternativa 100% segura si sientes cansancio en espalda baja. Bajada en 3s.',
        steps: ['Cadera pegada al banco todo el movimiento.', 'Sube talones hacia glúteos controlado.', 'Baja lento en 3 segundos.'],
        avoid: 'No despegues la pelvis.',
        youtubeQuery: 'curl femoral acostado en maquina tecnica correcta'
      }
    },
    leg_abductor_gym: {
      svgKey: 'hip_machine', isCardio: false,
      planA: {
        name: 'Máquina de Abductores de Cadera', sets: 3, reps: '15', restSec: 60,
        cue: 'Fortalece glúteo medio (estabilizador #1 de rodillas y cadera). Pausa 1s abierto.',
        steps: ['Espalda firme, almohadillas por fuera de rodillas.', 'Abre las piernas apretando costado del glúteo 1 segundo.', 'Cierra lento sin golpear las placas.'],
        avoid: 'No rebotes rápido.',
        youtubeQuery: 'maquina de abductores de cadera tecnica correcta'
      },
      planB: {
        name: 'Máquina de Aductores o Abducción en Polea', sets: 3, reps: '15', restSec: 60,
        cue: 'Movimiento lento y controlado para estabilidad de cadera y rodilla.',
        steps: ['Ajusta una apertura cómoda sin tirar de golpe.', 'Ejecuta fluido pausando 1 segundo en el cierre/apertura.', 'Regresa en 2–3 segundos.'],
        avoid: 'No uses rangos extremos forzados.',
        youtubeQuery: 'maquina de aductores de cadera tecnica correcta'
      }
    },
    leg_calf_gym: {
      svgKey: 'calf_raise', isCardio: false,
      planA: {
        name: 'Elevación de Gemelos en Máquina', sets: 3, reps: '15-20', restSec: 60,
        cue: 'Estira 1s abajo, sube completo 1s arriba. Cero rebotes.',
        steps: ['Apoya puntas dejando talones libres.', 'Baja talones completamente 1 segundo.', 'Sube de puntillas al máximo 1 segundo.'],
        avoid: 'No rebotes rápido.',
        youtubeQuery: 'elevacion de gemelos en maquina tecnica correcta'
      },
      planB: {
        name: 'Gemelos en Prensa de Piernas', sets: 3, reps: '15-20', restSec: 60,
        cue: 'Puntas en borde inferior, rodillas semidesbloqueadas, 1s pausa arriba y abajo.',
        steps: ['Apoya solo puntas en el borde inferior.', 'Empuja solo con los tobillos sin doblar rodillas.', 'Controla el estiramiento 1s.'],
        avoid: 'No trabes las rodillas.',
        youtubeQuery: 'gemelos en prensa de piernas tecnica correcta'
      }
    },
    leg_home_bridge: {
      svgKey: 'hip_machine', isCardio: false,
      planA: {
        name: 'Puente de Glúteo en el Piso (con Pausa 2s)', sets: 3, reps: '15', restSec: 60,
        cue: '100% amigable con rodillas y espalda baja. Empuja con talones y aprieta glúteos arriba.',
        steps: ['Acuéstate boca arriba con rodillas dobladas y pies firmes.', 'Sube la cadera empujando con los talones hasta alinear rodillas y hombros.', 'Aprieta glúteos 2 segundos arriba y baja despacio.'],
        avoid: 'No arquees la zona lumbar subiendo de más.',
        youtubeQuery: 'puente de gluteo en casa tecnica correcta'
      },
      planB: {
        name: 'Puente de Glúteo a Una Pierna (o con Peso en Cadera)', sets: 3, reps: '12/lado', restSec: 60,
        cue: 'Coloca una mochila/mancuerna sobre la cadera o hazlo a una pierna para mayor reto.',
        steps: ['Mantén pelvis nivelada al subir.', 'Pausa 1 segundo arriba apretando fuerte.', 'Baja controlado.'],
        avoid: 'No dejes caer un lado de la cadera.',
        youtubeQuery: 'puente de gluteo unilateral tecnica correcta'
      }
    },
    leg_home_squat: {
      svgKey: 'leg_press', isCardio: false,
      planA: {
        name: 'Sentadilla a la Silla (Controlada en 3s)', sets: 3, reps: '12-15', restSec: 60,
        cue: 'Toca suavemente la silla con los glúteos y sube empujando con todo el pie. Protege rodillas.',
        steps: ['Párate frente a una silla firme con pies al ancho de hombros.', 'Lleva cadera atrás bajando en 3 segundos hasta rozar la silla.', 'Sube sin impulso manteniendo rodillas alineadas con tus pies.'],
        avoid: 'No te dejes caer sentado de golpe ni metas rodillas adentro.',
        youtubeQuery: 'sentadilla a la silla principiantes tecnica correcta'
      },
      planB: {
        name: 'Subidas Lentas a Escalón Bajo (Step-Up)', sets: 3, reps: '10/lado', restSec: 60,
        cue: 'Sube despacio empujando con el talón de arriba y baja controlando 3 segundos.',
        steps: ['Coloca un pie completo sobre un escalón estable.', 'Sube sin impulsarte con la pierna de abajo.', 'Baja muy lento controlando la rodilla.'],
        avoid: 'No uses un escalón demasiado alto si molesta la rodilla.',
        youtubeQuery: 'step up en casa piernas tecnica correcta'
      }
    },

    // CORE & CARDIO
    core_pallof_gym: {
      svgKey: 'plank_core', isCardio: false,
      planA: {
        name: 'Pallof Press en Polea Media', sets: 3, reps: '12/lado', restSec: 60,
        cue: 'De lado a la polea, empuja al frente resistiendo el giro. Protege la columna.',
        steps: ['Polea a altura del pecho, párate de lado con pies firmes.', 'Empuja las manos hacia adelante sin dejar que el cable te gire.', 'Pausa 1s, vuelve al pecho y cambia de lado.'],
        avoid: 'No gires los hombros ni arquees la espalda.',
        youtubeQuery: 'pallof press en polea tecnica correcta abdomen'
      },
      planB: {
        name: 'Plancha Frontal Controlada (o en Rodillas)', sets: 3, reps: '30-40s', restSec: 60,
        cue: 'Aprieta abdomen y glúteos formando una tabla firme, respirando por la nariz.',
        steps: ['Apoya antebrazos debajo de tus hombros.', 'Aprieta glúteos y mete el ombligo sin hundir la cadera.', 'Mantén 30–40s respirando suave.'],
        avoid: 'No dejes caer la zona lumbar.',
        youtubeQuery: 'plancha abdominal principiantes tecnica correcta'
      }
    },
    core_deadbug_home: {
      svgKey: 'plank_core', isCardio: false,
      planA: {
        name: 'Deadbug Controlado (Abdomen Seguro)', sets: 3, reps: '10/lado', restSec: 60,
        cue: 'Boca arriba, espalda baja 100% pegada al suelo; extiende brazo y pierna contrarios lento.',
        steps: ['Acuéstate boca arriba con brazos al techo y rodillas dobladas a 90°.', 'Aplasta la zona lumbar contra el piso y baja lento brazo derecho + pierna izquierda.', 'Vuelve al centro y alterna de lado.'],
        avoid: 'Si la espalda se despega del piso, baja menos la pierna.',
        youtubeQuery: 'deadbug ejercicio abdomen tecnica correcta'
      },
      planB: {
        name: 'Plancha Lateral (Rodillas Apoyadas o Completa)', sets: 3, reps: '25-30s/lado', restSec: 60,
        cue: 'Codo debajo del hombro, sube cadera formando línea recta.',
        steps: ['Apoya antebrazo justo bajo el hombro.', 'Eleva la cadera apretando abdomen y costado.', 'Respira tranquilo 25–30s por lado.'],
        avoid: 'No dejes caer la cadera al piso.',
        youtubeQuery: 'plancha lateral principiantes tecnica correcta'
      }
    },
    cardio_z2_gym: {
      svgKey: 'cardio_z2', isCardio: true, cardioMinutes: 25,
      planA: {
        name: 'Cardio Zona 2 (Caminadora Inclinada / Elíptica)', sets: 1, reps: '25 min', restSec: 60,
        cue: 'Inclinación 5–8%, paso firme 4.5–5.2 km/h. Debes poder hablar frases cortas respirando por la nariz.',
        steps: ['Ajusta inclinación 5–8% o elige elíptica suave sin impacto.', 'Mantén paso constante respirando por la nariz.', 'Enfría los últimos 2 minutos bajando intensidad.'],
        avoid: 'No corras si tienes molestias en rodillas o sobrepeso; caminar inclinado quema grasa sin impacto.',
        youtubeQuery: 'caminadora inclinada zona 2 tecnica correcta'
      },
      planB: {
        name: 'Bicicleta Estática Zona 2', sets: 1, reps: '25 min', restSec: 60,
        cue: 'Sillín a altura de cadera, pedaleo fluido sin impacto durante 25 min.',
        steps: ['Ajusta el sillín para que tu rodilla quede apenas doblada abajo.', 'Pedalea a esfuerzo moderado conversacional.', 'Hidrátate al terminar.'],
        avoid: 'No pongas el sillín demasiado bajo.',
        youtubeQuery: 'ajustar bicicleta estatica correctamente rodillas'
      }
    },
    cardio_z2_home: {
      svgKey: 'cardio_z2', isCardio: true, cardioMinutes: 20,
      planA: {
        name: 'Caminata Rápida o Marcha Activa (Zona 2)', sets: 1, reps: '20 min', restSec: 60,
        cue: 'Sin saltos ni impacto. Paso ligero constante respirando por la nariz.',
        steps: ['Camina a paso enérgico al aire libre o haz marcha activa en casa.', 'Debes sentir el pulso elevado pero poder hablar frases cortas.', 'Completa 20 minutos continuos.'],
        avoid: 'No hagas saltos fuertes si tienes dolor en rodillas o tobillos.',
        youtubeQuery: 'caminata cardio en casa sin impacto 20 minutos'
      },
      planB: {
        name: 'Circuito Suave de Movilidad y Pasos (Sin Impacto)', sets: 1, reps: '20 min', restSec: 60,
        cue: 'Alterna pasos laterales, rodillas suaves al pecho y movilidad de hombros.',
        steps: ['Mantén movimiento continuo sin saltos.', 'Respira profundo por la nariz.', 'Bebe agua cada 5–10 minutos.'],
        avoid: 'Evita quedarte sin aire.',
        youtubeQuery: 'cardio bajo impacto en casa principiantes'
      }
    }
  };

  /* ---------------- Nutrition Calculator (Mifflin-St Jeor + NEAT + Multi-Goal) ---------------- */
  function calculateTargets(intake) {
    const weight = Math.max(35, Math.min(220, Number(intake.weight) || 75));
    const height = Math.max(130, Math.min(220, Number(intake.heightCm) || 170));
    const age = Math.max(15, Math.min(85, Number(intake.age) || 30));
    const sex = intake.sex === 'female' ? 'female' : 'male';

    const bmr = sex === 'female'
      ? (10 * weight) + (6.25 * height) - (5 * age) - 161
      : (10 * weight) + (6.25 * height) - (5 * age) + 5;

    const activityMap = { sedentary: 1.25, light: 1.38, active: 1.52, very_active: 1.65 };
    const neatFactor = activityMap[intake.activityLevel] || 1.35;
    const daysBonus = ((Number(intake.daysPerWeek) || 4) - 3) * 0.03;
    const tdee = bmr * Math.max(1.2, Math.min(1.88, neatFactor + daysBonus));

    const goals = Array.isArray(intake.goals) && intake.goals.length
      ? intake.goals
      : [intake.goal || 'recomp'];
    const gSet = new Set(goals);

    let mult = 0.94;
    let proteinPerKg = 1.8;
    if (gSet.has('fat_loss') && gSet.has('muscle')) {
      mult = 0.94; proteinPerKg = 1.9;
    } else if (gSet.has('fat_loss')) {
      mult = gSet.has('health') ? 0.85 : 0.82; proteinPerKg = 1.9;
    } else if (gSet.has('muscle')) {
      mult = 1.10; proteinPerKg = 1.85;
    } else if (gSet.has('recomp')) {
      mult = 0.94; proteinPerKg = 1.85;
    } else {
      mult = 1.0; proteinPerKg = 1.65;
    }

    const goalNames = {
      fat_loss: 'Perder grasa',
      recomp: 'Recomposición',
      muscle: 'Ganar músculo',
      health: 'Salud y energía'
    };
    const goalLabel = goals.map((g) => goalNames[g] || g).join(' + ');

    const minKcal = sex === 'female' ? 1350 : 1550;
    const kcal = Math.round(Math.max(minKcal, tdee * mult) / 50) * 50;
    const refWeight = Math.min(weight, (height - 100) * 1.15);
    const proteinG = Math.round(Math.max(85, Math.min(200, refWeight * proteinPerKg)) / 5) * 5;
    const fatG = Math.round(Math.max(45, (kcal * 0.27) / 9) / 5) * 5;
    const carbsG = Math.round(Math.max(80, (kcal - proteinG * 4 - fatG * 9) / 4) / 5) * 5;
    const waterGoal = Math.max(8, Math.min(16, Math.round((weight * 36) / 250)));

    return {
      kcal, proteinG, carbsG, fatG, waterGoal, goalLabel,
      kcalText: `~${kcal.toLocaleString('es-VE')} kcal`,
      proteinText: `${proteinG - 10}–${proteinG + 5}g proteína`
    };
  }

  /* ---------------- Dynamic Meal Generator (Individual · Exclusions + Free Text) ---------------- */
  function generateMeals(intake, targets) {
    const ex = new Set(intake.exclusions || []);
    const customExText = (intake.exclusionsOther || '').trim();
    const customLower = customExText.toLowerCase();

    const noDairy = ex.has('no_dairy');
    const noGluten = ex.has('no_gluten');
    const noFish = ex.has('no_fish');
    const noEggs = ex.has('no_eggs');
    const noRedMeat = ex.has('no_red_meat');
    const isVeg = ex.has('vegetarian');
    const noCoffee = customLower.includes('café') || customLower.includes('cafe');

    const mealsCount = Number(intake.mealsPerDay) || 4;
    const schedule = intake.workoutTime || 'morning_fasted';
    const isVzla = intake.market !== 'intl';
    const goals = new Set(intake.goals || [intake.goal || 'recomp']);

    const scale = targets.kcal / 2100;
    const protGramsMain = Math.round((150 * Math.max(0.75, Math.min(1.35, scale))) / 10) * 10;
    const eggsCount = scale < 0.85 ? 2 : 3;

    const dairyTxt = noDairy ? '1/4 aguacate o 1 cda aceite de oliva' : (isVzla ? '40g queso blanco duro' : '40g queso fresco');
    const dairySnack = noDairy ? '1 puñado de frutos secos + fruta' : (isVzla ? '50g queso blanco + fruta de temporada' : 'Yogur griego o 50g queso fresco + fruta');
    const carbBreak = isVzla
      ? (noGluten ? '1 arepa mediana asada (harina de maíz)' : '1 arepa mediana asada o 2 tostadas integrales')
      : (noGluten ? '1 taza de avena o 2 tortitas de arroz' : '2 rebanadas de pan integral o 1 taza de avena');
    const carbLunch = isVzla
      ? (noGluten ? '1 taza arroz + 1/2 taza caraotas/lentejas (o plátano/yuca)' : '1 taza arroz o pasta + 1/2 taza caraotas/lentejas')
      : (noGluten ? '1 taza arroz o papa asada + 1/2 taza lentejas' : '1 taza arroz/pasta + 1/2 taza legumbres');

    let breakProt = '';
    if (isVeg && noEggs) breakProt = '1 taza de caraotas/lentejas o tofu revuelto con tomate y cebolla';
    else if (noEggs) breakProt = `${Math.round(protGramsMain * 0.75)}g pollo desmechado${noRedMeat ? '' : ' o carne mechada'}`;
    else breakProt = `${eggsCount} huevos revueltos con tomate y cebolla`;

    let lunchProt = '';
    if (isVeg) lunchProt = `${protGramsMain}g tofu/soya texturizada o doble porción de lentejas/garbanzos`;
    else {
      const opts = ['pollo'];
      if (!noFish) opts.push('pescado/sardinas');
      if (!noRedMeat) opts.push('carne magra');
      lunchProt = `${protGramsMain}g ${opts.join(' o ')} guisado/a`;
    }

    let dinnerProt = '';
    if (isVeg) dinnerProt = noEggs ? 'Tofu o granos salteados con vegetales' : `${eggsCount} huevos + vegetales salteados`;
    else {
      const opts = ['pollo'];
      if (!noFish) opts.push('pescado/sardinas');
      if (!noEggs) opts.push(`${eggsCount} huevos`);
      dinnerProt = `${Math.round(protGramsMain * 0.85)}g ${opts.join(' o ')}`;
    }

    const drinkNote = noCoffee ? 'Bebida: agua o té sin café.' : 'Bebida: agua, té o bebida sin azúcar.';
    const preFruit = isVzla ? '1 cambur pequeño o 1/2 plátano asado' : '1 banana pequeña o 1 manzana';

    const times = {
      morning_fasted: ['6:30 AM', '8:30 AM', '1:30 PM', '5:00 PM', '8:00 PM'],
      morning_fed: ['7:30 AM', '11:00 AM', '1:30 PM', '5:00 PM', '8:00 PM'],
      midday: ['8:00 AM', '11:30 AM', '2:00 PM', '5:30 PM', '8:30 PM'],
      afternoon: ['8:00 AM', '1:00 PM', '4:30 PM', '7:30 PM', '9:00 PM'],
      evening: ['8:00 AM', '1:00 PM', '5:00 PM', '6:30 PM', '9:00 PM']
    }[schedule] || ['7:00 AM', '9:00 AM', '1:30 PM', '5:00 PM', '8:00 PM'];

    const perMealProt = Math.round(targets.proteinG / Math.max(3, mealsCount - (mealsCount === 5 ? 1 : 0)));

    const mPre = {
      id: 'm1', emoji: '🍌', time: times[0],
      title: schedule === 'morning_fasted' ? 'Pre-Entreno Ligero' : 'Arranque Hidratado',
      proteinNote: 'Energía rápida',
      handPortion: '💧 400ml agua + 🍌 1 fruta',
      description: `400 ml agua + pizca de sal + ${preFruit}.`,
      swaps: isVzla
        ? 'Intercambios: 3 cdas de avena rápida en agua, o 1/2 plátano sancochado.'
        : 'Intercambios: 3 cdas de avena en agua o 1 tostada con miel ligera.'
    };

    const mBreak = {
      id: 'm2', emoji: '🍳', time: mealsCount === 5 ? times[1] : times[0],
      title: schedule.startsWith('morning') ? 'Desayuno Post-Entreno' : 'Desayuno Proteico',
      proteinNote: `~${perMealProt}g prot`,
      handPortion: '✋ 2 palmas prot · ✊ 1 puño carbos',
      description: `${breakProt} + ${dairyTxt} + ${carbBreak}.`,
      swaps: `Opción B: Panquecas de avena (60g avena${noEggs ? ' + chía' : ' + 2 huevos'} + fruta). ${drinkNote}`
    };

    const mLunch = {
      id: 'm3', emoji: '🍗', time: times[2],
      title: 'Almuerzo Completo',
      proteinNote: `~${Math.round(perMealProt * 1.15)}g prot`,
      handPortion: '✋ 2 palmas prot · ✊ 1.5 puños carbos',
      description: `${lunchProt} con vegetales rallados o salteados + ${carbLunch}.`,
      swaps: isVzla
        ? 'Vegetales prácticos: sofrito + zanahoria/calabacín rallado o repollo salteado 3 min. Carbo: arroz, yuca, papa o 1/2 plátano.'
        : 'Vegetales salteados o al horno + arroz, papa, batata o quinoa.'
    };

    const mSnack = {
      id: 'm4', emoji: '🥜', time: times[3],
      title: schedule === 'afternoon' || schedule === 'evening' ? 'Merienda Pre-Entreno' : 'Merienda Práctica',
      proteinNote: `~${Math.round(perMealProt * 0.55)}g prot`,
      handPortion: '✋ 1 palma prot · ✊ 1/2 puño carbos',
      description: noEggs
        ? `${dairySnack}${isVzla ? ' + 2 ruedas de casabe o 1 fruta.' : '.'}`
        : `2 huevos sancochados + ${preFruit}${isVzla ? ' (o 2 ruedas de casabe).' : '.'}`,
      swaps: `Alternativa: ${dairySnack}, o 1 taza de avena cocida con canela.`
    };

    const mDinner = {
      id: 'm5', emoji: '🥗', time: times[4],
      title: 'Cena Reparadora',
      proteinNote: `~${perMealProt}g prot`,
      handPortion: '✋ 2 palmas prot · 👍 1 pulgar grasa',
      description: `${dinnerProt} + ${dairyTxt} + vegetales salteados o al airfryer.`,
      swaps: goals.has('muscle')
        ? `Por tu meta muscular, agrega ${isVzla ? '1 arepa pequeña o 1/2 plátano asado' : '1 taza de arroz o papa asada'}.`
        : `Los días de pierna fuerte agrega ${isVzla ? '1/2 arepa, 1 casabe o 1/2 plátano asado' : '1 porción pequeña de carbohidrato'}.`
    };

    if (mealsCount === 3) return [mBreak, mLunch, mDinner];
    if (mealsCount === 4) return [mBreak, mLunch, mSnack, mDinner];
    return [mPre, mBreak, mLunch, mSnack, mDinner];
  }

  /* ---------------- Dynamic Individual Shopping List (1 Persona) ---------------- */
  function generateShopping(intake) {
    const ex = new Set(intake.exclusions || []);
    const noDairy = ex.has('no_dairy');
    const noFish = ex.has('no_fish');
    const noEggs = ex.has('no_eggs');
    const noRedMeat = ex.has('no_red_meat');
    const isVeg = ex.has('vegetarian');

    const weeklyItems = (w) => {
      const list = [];
      if (!noEggs) {
        list.push({ id: `w${w}_huevos`, week: w, cat: 'Semanal', name: 'Huevos (1 cartón / 30 uds)', price: 4.5, bought: false, sub: 'Proteína base económica para 1 persona' });
      }
      if (!isVeg) {
        list.push({ id: `w${w}_pollo`, week: w, cat: 'Semanal', name: 'Pollo entero / muslo / pechuga (1.5 kg)', price: 5.5, bought: false, sub: 'Cocinar y desmechar para varios días' });
        if (!noFish) {
          list.push({ id: `w${w}_sardinas`, week: w, cat: 'Semanal', name: 'Pescado / Sardinas frescas o 2 latas', price: 2.0, bought: false, sub: 'Omega-3 antiinflamatorio · Alt: atún económico' });
        }
      } else {
        list.push({ id: `w${w}_tofu`, week: w, cat: 'Semanal', name: 'Tofu / Soya texturizada / Garbanzos (800g)', price: 4.0, bought: false, sub: 'Base de proteína vegetal semanal' });
      }
      list.push({ id: `w${w}_carbs`, week: w, cat: 'Semanal', name: 'Plátano (1 kg) + Cambur / Fruta (1 kg)', price: 1.8, bought: false, sub: 'Alt: Papa o yuca según precio de la semana' });
      list.push({ id: `w${w}_vegs`, week: w, cat: 'Semanal', name: 'Vegetales surtidos (1.5 kg)', price: 1.5, bought: false, sub: 'Tomate, cebolla, zanahoria, repollo, calabacín' });
      return list;
    };

    const biweeklyItems = (w) => {
      const list = [];
      if (!noDairy) {
        list.push({ id: `q${w}_queso`, week: w, cat: 'Quincenal', name: 'Queso blanco duro/semi-duro (500g)', price: 3.0, bought: false, sub: 'Alt: Cuajada o ricotta en oferta' });
      } else {
        list.push({ id: `q${w}_aguacate`, week: w, cat: 'Quincenal', name: 'Aguacates de temporada (2–3 uds)', price: 2.5, bought: false, sub: 'Grasa saludable sin lácteos' });
      }
      list.push({ id: `q${w}_granos`, week: w, cat: 'Quincenal', name: 'Granos secos: caraotas/lentejas (500g)', price: 1.5, bought: false, sub: 'Rinden toda la quincena' });
      list.push({ id: `q${w}_harina`, week: w, cat: 'Quincenal', name: 'Harina de maíz precocida (1 kg)', price: 1.3, bought: false, sub: 'Libre de gluten · Alt: casabe' });
      list.push({ id: `q${w}_arroz`, week: w, cat: 'Quincenal', name: 'Arroz blanco (1 kg)', price: 1.5, bought: false, sub: 'Alt: pasta o papa' });
      list.push({ id: `q${w}_avena`, week: w, cat: 'Quincenal', name: 'Avena en hojuelas (500g)', price: 1.3, bought: false, sub: 'Panquecas y meriendas prácticas' });
      return list;
    };

    const monthlyItems = () => {
      const list = [
        { id: 'm1_aceite', week: 1, cat: 'Mensual', name: 'Aceite vegetal / oliva (1 L)', price: 3.5, bought: false, sub: 'Usar medido por cucharadita o atomizador' },
        { id: 'm1_cond', week: 1, cat: 'Mensual', name: 'Condimentos (ajo, cúrcuma, orégano, sal)', price: 2.5, bought: false, sub: 'Sabor real sin calorías extra' },
        { id: 'm1_te', week: 1, cat: 'Mensual', name: 'Infusiones / té / limones', price: 2.0, bought: false, sub: 'Hidratación de mañana y tarde' }
      ];
      if (!isVeg && !noRedMeat) {
        list.splice(1, 0, { id: 'm1_carne', week: 1, cat: 'Mensual', name: 'Carne magra / molida (1 kg)', price: 6.0, bought: false, sub: 'Congelar en 4 porciones para variar el mes' });
      }
      return list;
    };

    return [
      ...weeklyItems(1), ...biweeklyItems(1), ...monthlyItems(),
      ...weeklyItems(2),
      ...weeklyItems(3), ...biweeklyItems(3),
      ...weeklyItems(4)
    ];
  }

  /* ---------------- Dynamic Workout Split Generator (1–7 Days, 15/30/45/60 min) ---------------- */
  function cloneEx(key, idOverride, setsOverride) {
    const src = EX_CATALOG[key];
    const obj = JSON.parse(JSON.stringify(src));
    obj.id = idOverride;
    if (setsOverride && !obj.isCardio) {
      obj.planA.sets = setsOverride;
      if (obj.planB) obj.planB.sets = setsOverride;
    }
    return obj;
  }

  function generateWorkouts(intake) {
    const daysN = Math.max(1, Math.min(7, Number(intake.daysPerWeek) || 4));
    const mins = Number(intake.sessionMinutes) || 45;
    const isHome = intake.location === 'home';
    const exp = intake.experience || 'zero';
    const injuries = new Set(intake.injuries || []);
    const medical = new Set(intake.medical || []);

    const hasKnee = injuries.has('knee');
    const hasBack = injuries.has('back');
    const hasShoulder = injuries.has('shoulder');
    const hasResp = medical.has('respiratory');

    const baseSets = (mins <= 15) ? 2 : ((exp === 'zero' || mins <= 30) ? 2 : (mins >= 60 && exp === 'intermediate' ? 4 : 3));
    const maxExPerDay = mins <= 15 ? 3 : (mins <= 30 ? 4 : 5);

    const nasalNote = hasResp ? ' respirando suave y controlado por la nariz (guía respiratoria)' : ' respirando por la nariz';

    const makeWarmup = (type) => {
      const list = [`2 min caminata suave, bici o movilidad${nasalNote}`];
      if (type === 'lower' && hasKnee) {
        list.push('OBLIGATORIO (Rodilla Segura): Sostén fijo de cuádriceps a 45–60° (2×30s con carga suave o pared)');
      } else if (type === 'upper' || type === 'full') {
        list.push(hasShoulder
          ? '15 círculos suaves de hombros + rotaciones externas sin dolor'
          : '15 rotaciones escapulares + movilidad de hombros');
      } else if (type === 'core') {
        list.push('3 min movilidad de espalda alta + 5 respiraciones lentas');
      }
      if (type !== 'core' && mins > 15) {
        list.push('1 serie ligera de calentamiento (50% peso) en el primer ejercicio');
      }
      return list;
    };

    const pick = (gymKey, homeKey, id, sets = baseSets) => cloneEx(isHome ? homeKey : gymKey, id, sets);

    const buildUpperA = (idPrefix) => [
      pick('push_incline_gym', 'push_home', `${idPrefix}1`),
      pick('pull_vertical_gym', 'pull_home', `${idPrefix}2`),
      pick(hasShoulder ? 'posture_facepull_gym' : 'shoulder_lat_gym', 'shoulder_home', `${idPrefix}3`),
      pick('pull_row_gym', 'pull_home', `${idPrefix}4`),
      pick('arms_triceps_gym', 'arms_home', `${idPrefix}5`)
    ].slice(0, maxExPerDay);

    const buildUpperB = (idPrefix) => [
      pick('pull_row_gym', 'pull_home', `${idPrefix}1`),
      pick('push_flat_gym', 'push_home', `${idPrefix}2`),
      pick('posture_facepull_gym', 'shoulder_home', `${idPrefix}3`),
      pick('shoulder_lat_gym', 'shoulder_home', `${idPrefix}4`),
      pick('arms_superset_gym', 'arms_home', `${idPrefix}5`)
    ].slice(0, maxExPerDay);

    const buildLowerA = (idPrefix) => [
      pick('leg_curl_gym', 'leg_home_bridge', `${idPrefix}1`),
      pick('leg_press_gym', 'leg_home_squat', `${idPrefix}2`),
      pick('leg_abductor_gym', 'leg_home_bridge', `${idPrefix}3`),
      pick(hasBack ? 'leg_hip_thrust_gym' : 'leg_calf_gym', 'leg_home_squat', `${idPrefix}4`),
      pick('core_pallof_gym', 'core_deadbug_home', `${idPrefix}5`)
    ].slice(0, maxExPerDay);

    const buildLowerB = (idPrefix) => [
      pick('leg_hip_thrust_gym', 'leg_home_bridge', `${idPrefix}1`),
      pick(hasBack ? 'leg_curl_gym' : 'leg_rdl_gym', 'leg_home_bridge', `${idPrefix}2`),
      pick('leg_press_gym', 'leg_home_squat', `${idPrefix}3`),
      pick('leg_abductor_gym', 'core_deadbug_home', `${idPrefix}4`),
      pick('leg_calf_gym', 'leg_home_squat', `${idPrefix}5`)
    ].slice(0, maxExPerDay);

    const buildFullBody = (idPrefix, variant) => (variant === 'A'
      ? [
          pick('leg_press_gym', 'leg_home_squat', `${idPrefix}1`),
          pick('push_incline_gym', 'push_home', `${idPrefix}2`),
          pick('pull_row_gym', 'pull_home', `${idPrefix}3`),
          pick('leg_curl_gym', 'leg_home_bridge', `${idPrefix}4`),
          pick('core_pallof_gym', 'core_deadbug_home', `${idPrefix}5`)
        ]
      : [
          pick('leg_hip_thrust_gym', 'leg_home_bridge', `${idPrefix}1`),
          pick('pull_vertical_gym', 'pull_home', `${idPrefix}2`),
          pick('push_flat_gym', 'push_home', `${idPrefix}3`),
          pick('posture_facepull_gym', 'shoulder_home', `${idPrefix}4`),
          pick('core_pallof_gym', 'core_deadbug_home', `${idPrefix}5`)
        ]
    ).slice(0, maxExPerDay);

    const buildCoreCardio = (idPrefix, cardioMin) => {
      const cMin = mins <= 15 ? 10 : (mins <= 30 ? 15 : cardioMin);
      const cardio = pick('cardio_z2_gym', 'cardio_z2_home', `${idPrefix}4`, 1);
      cardio.cardioMinutes = cMin;
      cardio.planA.reps = `${cMin} min`;
      if (cardio.planB) cardio.planB.reps = `${cMin} min`;
      return [
        pick('core_pallof_gym', 'core_deadbug_home', `${idPrefix}1`, Math.min(3, baseSets)),
        pick('posture_facepull_gym', 'shoulder_home', `${idPrefix}2`, Math.min(3, baseSets)),
        cardio
      ].slice(0, maxExPerDay);
    };

    const weekDays = [
      { id: 'lun', shortLabel: 'Lun', tabLabel: 'Lun · Superior A', title: 'Lunes — Tren Superior A', subtitle: 'Pecho superior, espalda alta y hombros', duration: mins, kneeProtocol: false, warmup: makeWarmup('upper'), exercises: buildUpperA('lun') },
      { id: 'mar', shortLabel: 'Mar', tabLabel: 'Mar · Pierna A', title: `Martes — Tren Inferior A${hasKnee ? ' (Rodilla Segura)' : ''}`, subtitle: hasKnee ? 'Protocolo isométrico + isquios antes de prensa' : 'Pierna completa y estabilidad', duration: mins, kneeProtocol: hasKnee, warmup: makeWarmup('lower'), exercises: buildLowerA('mar') },
      { id: 'mie', shortLabel: 'Mié', tabLabel: 'Mié · Core + Z2', title: 'Miércoles — Core, Postura y Zona 2', subtitle: 'Descarga articular, postura y Cardio Zona 2', duration: mins, kneeProtocol: false, warmup: makeWarmup('core'), exercises: buildCoreCardio('mie', 25) },
      { id: 'jue', shortLabel: 'Jue', tabLabel: 'Jue · Superior B', title: 'Jueves — Tren Superior B', subtitle: 'Tirón, amplitud dorsal, deltoides y brazos', duration: mins, kneeProtocol: false, warmup: makeWarmup('upper'), exercises: buildUpperB('jue') },
      { id: 'vie', shortLabel: 'Vie', tabLabel: 'Vie · Pierna B', title: 'Viernes — Tren Inferior B (Posterior)', subtitle: 'Glúteos, isquiotibiales y estabilidad', duration: mins, kneeProtocol: hasKnee, warmup: makeWarmup('lower'), exercises: buildLowerB('vie') },
      { id: 'sab', shortLabel: 'Sáb', tabLabel: 'Sáb · Activo + Z2', title: 'Sábado — Metabólico Postural + Zona 2', subtitle: 'Hábito activo y gasto calórico sin impacto', duration: mins, kneeProtocol: false, warmup: makeWarmup('core'), exercises: [pick('pull_vertical_gym', 'pull_home', 'sab1', Math.min(3, baseSets)), pick('push_flat_gym', 'push_home', 'sab2', Math.min(3, baseSets)), ...buildCoreCardio('sab', 20).slice(1)].slice(0, maxExPerDay) },
      { id: 'dom', shortLabel: 'Dom', tabLabel: 'Dom · Movilidad + Z2', title: 'Domingo — Recuperación Activa y Movilidad', subtitle: 'Caminata suave, respiración y movilidad sin fatiga', duration: mins, kneeProtocol: false, warmup: makeWarmup('core'), exercises: buildCoreCardio('dom', 20) }
    ];

    if (daysN <= 3) {
      weekDays[0] = { id: 'lun', shortLabel: 'Lun', tabLabel: 'Lun · Full Body A', title: 'Lunes — Cuerpo Completo A', subtitle: 'Pierna, empuje y espalda', duration: mins, kneeProtocol: hasKnee, warmup: makeWarmup('full'), exercises: buildFullBody('lun', 'A') };
      weekDays[2] = { id: 'mie', shortLabel: 'Mié', tabLabel: 'Mié · Full Body B', title: 'Miércoles — Cuerpo Completo B', subtitle: 'Glúteos, postura y tirón', duration: mins, kneeProtocol: hasKnee, warmup: makeWarmup('full'), exercises: buildFullBody('mie', 'B') };
      weekDays[4] = { id: 'vie', shortLabel: 'Vie', tabLabel: 'Vie · Full Body C', title: 'Viernes — Cuerpo Completo + Zona 2', subtitle: 'Fuerza equilibrada y quema sin impacto', duration: mins, kneeProtocol: hasKnee, warmup: makeWarmup('full'), exercises: [...buildFullBody('vie', 'A').slice(0, Math.max(2, maxExPerDay - 1)), pick('cardio_z2_gym', 'cardio_z2_home', 'vie4', 1)] };
    }

    return weekDays;
  }

  function buildHomeExpressDay() {
    return {
      id: 'home_express',
      shortLabel: 'Casa',
      tabLabel: '🏠 Express en Casa',
      title: 'Rutina Express en Casa (15 min)',
      subtitle: 'Plan de respaldo sin equipo para no perder el hábito',
      duration: 15,
      kneeProtocol: false,
      warmup: ['2 min movilidad articular suave (hombros, cadera y tobillos) respirando por la nariz'],
      exercises: [
        cloneEx('leg_home_bridge', 'hx1', 2),
        cloneEx('push_home', 'hx2', 2),
        cloneEx('core_deadbug_home', 'hx3', 2),
        cloneEx('cardio_z2_home', 'hx4', 1)
      ]
    };
  }

  /* ---------------- Diagnostic Summary Builder ---------------- */
  function buildDiagnosis(intake, targets, workoutDays) {
    const notes = [];
    const injuries = intake.injuries || [];
    const medical = intake.medical || [];
    const targetDays = Math.max(1, Math.min(7, Number(intake.daysPerWeek) || 4));

    notes.push(`Calculamos ~${targets.kcal} kcal y ${targets.proteinG}g de proteína/día según tus datos físicos, actividad diaria y meta (${targets.goalLabel}).`);
    notes.push(`Meta semanal de ${targetDays} ${targetDays === 1 ? 'día' : 'días'}/semana (${intake.sessionMinutes} min/sesión) para entrenar ${intake.location === 'home' ? 'en casa sin máquinas' : 'en gimnasio'}, con calendario flexible Lun–Dom para marcar descansos cuando quieras.`);

    if (injuries.includes('knee')) notes.push('🛡️ Protección de Rodillas activa: calentamiento isométrico previo, isquios antes de prensa y cero saltos.');
    if (injuries.includes('back')) notes.push('🛡️ Protección Lumbar activa: priorizamos máquinas con pecho apoyado, puente de glúteo y abdomen anti-rotación.');
    if (injuries.includes('shoulder')) notes.push('🛡️ Protección de Hombros activa: ángulos seguros a 45° y refuerzo postural con Face Pull.');
    if (injuries.includes('elbow')) notes.push('🛡️ Protección de Codos activa: agarres neutros (cuerda/martillo) y control de bajada.');
    if (medical.includes('respiratory')) notes.push('🫁 Guía Respiratoria activa: calentamiento nasal gradual e hidratación temprana.');
    if (intake.medicalOther && intake.medicalOther.trim()) {
      notes.push(`📋 Nota de salud registrada: "${intake.medicalOther.trim()}" — ajusta la intensidad según tu comodidad y consulta con tu médico si es necesario.`);
    }
    if (medical.includes('hypertension') || medical.includes('pregnancy')) {
      notes.push('⚕️ Aviso importante: al reportar esta condición, valida la intensidad con tu médico antes de realizar esfuerzos altos.');
    }
    return notes;
  }

  function generateCompletePlan(intake) {
    const targets = calculateTargets(intake);
    const workoutDays = generateWorkouts(intake);
    const meals = generateMeals(intake, targets);
    const shopping = generateShopping(intake);
    const diagnosis = buildDiagnosis(intake, targets, workoutDays);
    const targetDays = Math.max(1, Math.min(7, Number(intake.daysPerWeek) || 4));

    const exNames = {
      no_dairy: 'Sin lácteos', no_gluten: 'Sin gluten', no_fish: 'Sin pescado',
      no_eggs: 'Sin huevo', no_red_meat: 'Sin carnes rojas', vegetarian: 'Vegetariano'
    };
    const exParts = (intake.exclusions || []).map((k) => exNames[k] || k);
    if (intake.exclusionsOther && intake.exclusionsOther.trim()) {
      exParts.push(`Evitar: ${intake.exclusionsOther.trim()}`);
    }
    const exclusionsLabel = exParts.length ? exParts.join(' · ') : 'Alimentación balanceada';

    const profile = {
      name: (intake.name || '').trim() || 'Atleta',
      sex: intake.sex || 'male',
      age: Number(intake.age) || 30,
      heightCm: Number(intake.heightCm) || 170,
      startWeight: Number(intake.weight) || 75,
      targetWeight: Number(intake.targetWeight) || Number(intake.weight) || 70,
      activityLevel: intake.activityLevel || 'sedentary',
      goals: intake.goals || [intake.goal || 'recomp'],
      goalArchetype: intake.goalArchetype || 'athletic',
      focusAreas: intake.focusAreas || [],
      medical: intake.medical || [],
      medicalOther: (intake.medicalOther || '').trim(),
      injuries: intake.injuries || [],
      injuryPain: Number(intake.injuryPain) || 0,
      experience: intake.experience || 'zero',
      location: intake.location || 'gym',
      gym: intake.location === 'home' ? 'Entreno en Casa' : 'Gimnasio',
      daysPerWeek: targetDays,
      sessionMinutes: Number(intake.sessionMinutes) || 45,
      workoutTime: intake.workoutTime || 'morning_fasted',
      mealsPerDay: Number(intake.mealsPerDay) || 4,
      exclusions: intake.exclusions || [],
      exclusionsOther: (intake.exclusionsOther || '').trim(),
      market: intake.market || 'vzla',
      coachName: 'Mi Coach',
      program: `${targets.goalLabel} · ${targetDays} ${targetDays === 1 ? 'día' : 'días'}/sem`,
      phase: 1,
      kcal: targets.kcal,
      proteinG: targets.proteinG,
      carbsG: targets.carbsG,
      fatG: targets.fatG,
      kcalTarget: targets.kcalText,
      proteinTarget: targets.proteinText,
      dietRule: exclusionsLabel,
      waterGoal: targets.waterGoal,
      sleepGoal: '7–8 h',
      shoppingTitle: 'Compras del Mes (Individual)',
      shoppingSubtitle: intake.market === 'intl' ? 'Lista individual · 4 semanas' : 'Mercado Venezolano · 1 persona · 4 semanas',
      diagnosis,
      onboarded: true
    };

    return {
      profile,
      workoutDays,
      meals,
      shopping,
      monthlyBudget: Number(intake.monthlyBudget) || Math.max(40, Math.round(shopping.reduce((a, b) => a + b.price, 0))),
      initialMeasurements: intake.measurements || {}
    };
  }

  const PHASES = [
    { num: 1, label: 'Fase 1', period: 'Mes 1–2', title: 'Adaptación y técnica segura', summary: 'Creamos el hábito, protegemos articulaciones con bajadas lentas de 3 segundos y entrenamos dejando ~2 repeticiones en reserva (sensación "Justo ✓").' },
    { num: 2, label: 'Fase 2', period: 'Mes 3–4', title: 'Progresión constante', summary: 'Cuando completes tus series sintiéndote "Fácil", sube un poquito el peso o añade 1–2 repeticiones. Semana 12: descarga suave (-20% peso).' },
    { num: 3, label: 'Fase 3', period: 'Mes 5+', title: 'Consolidación y Anti-Rebote', summary: 'En semanas con poco tiempo aplica la Dosis Mínima Efectiva: 2 sesiones cuerpo completo de 35 min + tu meta de proteína. Conservas 95–100% del progreso.' }
  ];

  const GLOSSARY = [
    { term: '¿Cómo se sintió? (RIR)', desc: 'Repeticiones que te quedaron "en reserva". Fácil = sobraron 3+; Justo ✓ = sobraron 2 (¡ideal!); Al límite = casi no podías hacer otra.' },
    { term: 'Isometría articular', desc: 'Sostener la posición quieta por 30 segundos con peso suave. Activa y protege el tendón para entrenar sin dolor.' },
    { term: 'Cardio Zona 2', desc: 'Caminar inclinado, bici o marcha activa a un paso donde sudas pero todavía puedes hablar frases cortas respirando por la nariz.' },
    { term: 'Plan B (Alternativa)', desc: 'Si una máquina está ocupada o un movimiento te incomoda, toca "Máquina ocupada" para ver el sustituto exacto con su técnica y video.' }
  ];

  global.PLAN_ENGINE = {
    EXERCISE_SVGS,
    PHASES,
    GLOSSARY,
    calculateTargets,
    generateCompletePlan,
    buildHomeExpressDay
  };
})(window);
