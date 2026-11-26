/**
 * Salario AppzPlay — Motor Integral de Nómina y Consultorio Laboral Colombia
 * Basado en el Código Sustantivo del Trabajo (CST), Ley 50 de 1990 y Ley 2101 de 2021
 */

const LAB_PARAMS = {
  2026: { smmlv: 1565850, auxilio: 194700, horasMes: 230 },
  2025: { smmlv: 1423500, auxilio: 177000, horasMes: 230 },
  2024: { smmlv: 1300000, auxilio: 162000, horasMes: 240 }
};

let currentYear = 2025;

function formatCOP(val) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
  }).format(Math.round(val || 0));
}

function cleanNumber(str) {
  if (typeof str === 'number') return str;
  return parseFloat(String(str).replace(/[^\d]/g, '')) || 0;
}

// 1. PRIMA DE SERVICIOS
function calcularPrima(salario, dias, incluyeAuxilio = null) {
  salario = cleanNumber(salario);
  dias = Math.min(Math.max(parseInt(dias) || 0, 1), 180);
  const p = LAB_PARAMS[currentYear] || LAB_PARAMS[2025];
  const tieneAux = incluyeAuxilio !== null ? incluyeAuxilio : (salario <= p.smmlv * 2);
  const base = tieneAux ? (salario + p.auxilio) : salario;
  const valor = (base * dias) / 360;

  return {
    salarioBase: salario,
    diasTrabajados: dias,
    auxilioTransporte: tieneAux ? p.auxilio : 0,
    baseCalculo: base,
    valorPrima: Math.round(valor)
  };
}

// 2. HORAS EXTRAS Y RECARGOS (Ley 2101)
function calcularHorasExtras(salarioBase, horas = {}) {
  salarioBase = cleanNumber(salarioBase);
  const p = LAB_PARAMS[currentYear] || LAB_PARAMS[2025];
  const valorHoraOrdinaria = salarioBase / p.horasMes;

  // Factores oficiales CST
  const hed = (parseInt(horas.hed) || 0) * (valorHoraOrdinaria * 1.25); // +25%
  const hen = (parseInt(horas.hen) || 0) * (valorHoraOrdinaria * 1.75); // +75%
  const rn  = (parseInt(horas.rn)  || 0) * (valorHoraOrdinaria * 0.35); // +35% recargo nocturno
  const rdd = (parseInt(horas.rdd) || 0) * (valorHoraOrdinaria * 0.75); // Recargo dominical diurno (+75%)
  const hedd = (parseInt(horas.hedd) || 0) * (valorHoraOrdinaria * 2.00); // Extra dominical diurna (+100%)
  const hedn = (parseInt(horas.hedn) || 0) * (valorHoraOrdinaria * 2.50); // Extra dominical nocturna (+150%)

  const totalExtras = hed + hen + rn + rdd + hedd + hedn;

  return {
    salarioBase,
    valorHoraOrdinaria: Math.round(valorHoraOrdinaria),
    hed: Math.round(hed),
    hen: Math.round(hen),
    rn: Math.round(rn),
    rdd: Math.round(rdd),
    hedd: Math.round(hedd),
    hedn: Math.round(hedn),
    totalExtras: Math.round(totalExtras),
    totalDevengadoConExtras: Math.round(salarioBase + totalExtras)
  };
}

// 3. SALARIO NETO (DEDUCCIONES Y PAGO QUINCENAL)
function calcularSalarioNeto(salarioBruto, extras = 0, incluyeAux = null) {
  salarioBruto = cleanNumber(salarioBruto);
  extras = cleanNumber(extras);
  const p = LAB_PARAMS[currentYear] || LAB_PARAMS[2025];
  
  const tieneAux = incluyeAux !== null ? incluyeAux : (salarioBruto <= p.smmlv * 2);
  const baseCotizacion = salarioBruto + extras; // Las horas extras suman a seguridad social

  const descSalud = baseCotizacion * 0.04;
  const descPension = baseCotizacion * 0.04;

  let descFondo = 0;
  const smmlvCount = baseCotizacion / p.smmlv;
  if (smmlvCount >= 4 && smmlvCount < 16) descFondo = baseCotizacion * 0.01;
  else if (smmlvCount >= 16 && smmlvCount < 17) descFondo = baseCotizacion * 0.012;
  else if (smmlvCount >= 17 && smmlvCount < 18) descFondo = baseCotizacion * 0.014;
  else if (smmlvCount >= 18 && smmlvCount < 19) descFondo = baseCotizacion * 0.016;
  else if (smmlvCount >= 19 && smmlvCount < 20) descFondo = baseCotizacion * 0.018;
  else if (smmlvCount >= 20) descFondo = baseCotizacion * 0.02;

  const auxilio = tieneAux ? p.auxilio : 0;
  const totalDeducciones = descSalud + descPension + descFondo;
  const netoMensual = baseCotizacion - totalDeducciones + auxilio;
  const netoQuincenal = netoMensual / 2;

  return {
    salarioBruto,
    extras,
    baseCotizacion,
    auxilioTransporte: auxilio,
    descSalud: Math.round(descSalud),
    descPension: Math.round(descPension),
    descFondo: Math.round(descFondo),
    totalDeducciones: Math.round(totalDeducciones),
    netoMensual: Math.round(netoMensual),
    netoQuincenal: Math.round(netoQuincenal)
  };
}

// 4. INDEPENDIENTES (CONTRATO POR PRESTACIÓN DE SERVICIOS - PILA)
function calcularIndependiente(honorariosBrutos, nivelRiesgoArl = 1) {
  honorariosBrutos = cleanNumber(honorariosBrutos);
  const p = LAB_PARAMS[currentYear] || LAB_PARAMS[2025];

  // IBC legal: 40% de los honorarios (mínimo 1 SMMLV, máximo 25 SMMLV)
  let ibc = honorariosBrutos * 0.40;
  if (ibc < p.smmlv) ibc = p.smmlv;
  if (ibc > p.smmlv * 25) ibc = p.smmlv * 25;

  const aporteSalud = ibc * 0.125; // 12.5%
  const aportePension = ibc * 0.16; // 16.0%

  const porcentajesArl = { 1: 0.00522, 2: 0.01044, 3: 0.02436, 4: 0.0435, 5: 0.0696 };
  const pctArl = porcentajesArl[nivelRiesgoArl] || 0.00522;
  const aporteArl = ibc * pctArl;

  const totalPila = aporteSalud + aportePension + aporteArl;
  const netoBolsillo = honorariosBrutos - totalPila;

  return {
    honorariosBrutos,
    ibc: Math.round(ibc),
    aporteSalud: Math.round(aporteSalud),
    aportePension: Math.round(aportePension),
    aporteArl: Math.round(aporteArl),
    totalPila: Math.round(totalPila),
    netoBolsillo: Math.round(netoBolsillo),
    porcentajeDescuento: Math.round((totalPila / honorariosBrutos) * 100)
  };
}

// 5. LIQUIDACIÓN DE CONTRATO COMPLETA
function calcularLiquidacion(salario, diasAno, diasSemestrePrima, diasVac = null, tieneAux = null) {
  salario = cleanNumber(salario);
  diasAno = Math.min(Math.max(parseInt(diasAno) || 0, 1), 360);
  diasSemestrePrima = Math.min(Math.max(parseInt(diasSemestrePrima) || 0, 1), 180);
  
  const p = LAB_PARAMS[currentYear] || LAB_PARAMS[2025];
  const aplicaAux = tieneAux !== null ? tieneAux : (salario <= p.smmlv * 2);
  const baseConAux = aplicaAux ? (salario + p.auxilio) : salario;

  const cesantias = (baseConAux * diasAno) / 360;
  const interesesCesantias = (cesantias * diasAno * 0.12) / 360;
  const prima = (baseConAux * diasSemestrePrima) / 360;
  const diasV = diasVac !== null ? parseInt(diasVac) : diasAno;
  const vacaciones = (salario * diasV) / 720;

  const total = cesantias + interesesCesantias + prima + vacaciones;

  return {
    salarioBase: salario,
    auxilioTransporte: aplicaAux ? p.auxilio : 0,
    baseConAux,
    cesantias: Math.round(cesantias),
    interesesCesantias: Math.round(interesesCesantias),
    prima: Math.round(prima),
    vacaciones: Math.round(vacaciones),
    totalLiquidacion: Math.round(total)
  };
}

// 6. CONSULTORIO LABORAL INTELIGENTE (MOTOR DE RESPUESTAS A CUALQUIER PREGUNTA)
const BASE_CONOCIMIENTO_LABORAL = [
  {
    keywords: ['domingo', 'dominical', 'festivo', 'festivos'],
    title: '¿Cuánto me pagan por trabajar un domingo o festivo en Colombia?',
    responder: (texto, salario) => {
      const p = LAB_PARAMS[currentYear] || LAB_PARAMS[2025];
      const s = salario || p.smmlv;
      const hora = s / p.horasMes;
      const recargo = hora * 0.75;
      const horaDominical = hora * 1.75;
      const diaDominical = (s / 30) * 1.75;
      return {
        respuesta: `En Colombia, el trabajo en domingo o festivo se remunera con un **recargo del 75%** sobre el valor ordinario (Art. 179 del Código Sustantivo del Trabajo). Si tu salario mensual es de ${formatCOP(s)}, tu valor por día ordinario es de ${formatCOP(s/30)}, pero por trabajar un domingo completo te corresponden **${formatCOP(diaDominical)}** (el día ordinario + 75% de recargo). Si además es hora extra diurna dominical, se paga con recargo del 100% (${formatCOP(hora * 2)}/hora).`,
        articulo: 'Artículo 179 del Código Sustantivo del Trabajo (CST)'
      };
    }
  },
  {
    keywords: ['incapacidad', 'incapacitado', 'enfermedad', 'medica'],
    title: '¿Cuánto pagan por una incapacidad médica y me pueden despedir?',
    responder: (texto, salario) => {
      return {
        respuesta: `**1. Pago:** Si es enfermedad general (común), los días 1 y 2 los paga el empleador al 66.67%. A partir del día 3 y hasta el día 180, los paga la EPS al 66.67%. Si la incapacidad es de origen laboral (accidente de trabajo), la ARL paga el **100% del salario** desde el día siguiente.\n**Importante:** Por ley constitucional, ninguna incapacidad puede pagarse por debajo de 1 Salario Mínimo Legal Vigente.\n\n**2. Despido:** Está **estrictamente prohibido despedir a un trabajador incapacitado**. Tienes protección de estabilidad laboral reforzada (Ley 361 de 1997). El despido sin autorización del Ministerio de Trabajo es ineficaz y acarrea indemnización de 180 días de salario.`,
        articulo: 'Art. 227 del CST y Art. 26 de la Ley 361 de 1997'
      };
    }
  },
  {
    keywords: ['descontar', 'descuento', 'retener', 'prima', 'llegar tarde', 'falta'],
    title: '¿El empleador puede descontarme de la prima o del sueldo?',
    responder: () => {
      return {
        respuesta: `**NO.** El artículo 59 y 149 del Código Sustantivo del Trabajo prohíbe taxativamente al empleador deducir, retener o compensar suma alguna del salario o de las prestaciones sociales (como la prima de servicios) sin orden escrita previa firmada por el trabajador o mandamiento judicial.\nIncluso si cometiste una falta disciplinaria o dañaste herramientas de la empresa, el empleador NO puede descontarte dinero por su propia cuenta. Solo puede sancionarte con suspensión disciplinaria previa audiencia de descargos.`,
        articulo: 'Artículos 59 y 149 del Código Sustantivo del Trabajo'
      };
    }
  },
  {
    keywords: ['prestacion de servicios', 'contratista', 'ops', 'honorarios'],
    title: '¿Un contrato por prestación de servicios tiene derecho a prima o liquidación?',
    responder: () => {
      return {
        respuesta: `Bajo un contrato civil o comercial de prestación de servicios legalmente válido, el contratista **NO tiene derecho a prima de servicios, cesantías ni vacaciones**, ya que no existe relación laboral dependiente.\n\n**¡CUIDADO con el Contrato Realidad!** Si en tu prestación de servicios cumples un horario obligatorio, tienes jefes que te dan órdenes directas y tienes subordinación continua, la ley colombiana considera que existe un **Contrato Laboral Realidad** encubierto (Art. 24 del CST). Puedes demandar ante un juez laboral para que obliguen a la empresa a pagarte retroactivamente todas tus primas, cesantías y seguridad social.`,
        articulo: 'Artículo 24 del Código Sustantivo del Trabajo (Principio de Primacía de la Realidad)'
      };
    }
  },
  {
    keywords: ['renuncia', 'renuncie', 'aviso', 'preaviso'],
    title: '¿Si renuncio debo dar preaviso de 30 días o me descuentan dinero?',
    responder: () => {
      return {
        respuesta: `**NO.** Desde la modificación de la Ley 789 de 2002, **en Colombia ya no es obligatorio dar 30 días de preaviso para los trabajadores que renuncian**. Puedes renunciar de un día para otro y la empresa **NO tiene derecho a descontarte un solo peso** de tu liquidación final por no haber avisado con anterioridad. Tienen la obligación de pagarte el 100% de tus salarios trabajados, cesantías, prima proporcional y vacaciones.`,
        articulo: 'Ley 789 de 2002 (Derogó sanción por falta de preaviso del trabajador)'
      };
    }
  },
  {
    keywords: ['dotacion', 'uniforme', 'calzado', 'vestido'],
    title: '¿Quién tiene derecho a dotación de calzado y vestido de labor?',
    responder: () => {
      return {
        respuesta: `Tienen derecho a dotación gratuita todos los trabajadores que devenguen hasta **2 Salarios Mínimos Mensuales Legales Vigentes (SMMLV)** y lleven más de 3 meses en la empresa.\nEl empleador está obligado por ley a entregarla **3 veces al año** en las siguientes fechas:\n• 30 de abril\n• 31 de agosto\n• 20 de diciembre\n**Prohibido pagar en dinero:** El empleador no puede pagar la dotación en dinero en efectivo mientras la relación laboral esté vigente.`,
        articulo: 'Artículo 230 del Código Sustantivo del Trabajo'
      };
    }
  },
  {
    keywords: ['periodo de prueba', 'prueba'],
    title: '¿Cuánto dura el período de prueba y qué derechos tengo?',
    responder: () => {
      return {
        respuesta: `El período de prueba debe constar **siempre por escrito** en el contrato de trabajo. Sus límites máximos son:\n• En contratos a término indefinido o de 1 año o más: **Máximo 2 meses**.\n• En contratos inferiores a 1 año: No puede superar **la quinta parte (20%)** del plazo pactado.\nDurante el período de prueba tienes derecho a todas las prestaciones sociales (salud, pensión, cesantías y prima proporcional). La única diferencia es que cualquiera de las dos partes puede terminar el contrato sin pagar indemnización.`,
        articulo: 'Artículos 76 a 80 del Código Sustantivo del Trabajo'
      };
    }
  },
  {
    keywords: ['plazo liquidacion', 'cuando pagan liquidacion', 'cuanto tiempo'],
    title: '¿Cuánto tiempo tiene la empresa para pagarme la liquidación final?',
    responder: () => {
      return {
        respuesta: `La liquidación final de salarios y prestaciones sociales debe pagarse **el mismo día en que termina el contrato de trabajo**, o a más tardar en la fecha inmediatamente siguiente del corte de nómina ordinario.\nSi el empleador retiene o demora injustificadamente el pago, el artículo 65 del CST impone la sanción de **Brazo Caído**: la empresa debe pagarle al trabajador **un día de salario completo por cada día de retraso** hasta por 24 meses.`,
        articulo: 'Artículo 65 del Código Sustantivo del Trabajo (Indemnización Moratoria)'
      };
    }
  }
];

function consultarAsesorIA(preguntaUsuario, salarioActual = null) {
  const query = (preguntaUsuario || '').toLowerCase().trim();
  if (!query) {
    return {
      respuesta: "Por favor escribe tu consulta laboral (ej: '¿cuánto me pagan un domingo?', '¿me pueden descontar de la prima?', '¿cuándo pagan cesantías?').",
      articulo: 'Consultorio Laboral Salario AppzPlay'
    };
  }

  // Detectar si el usuario incluyó una cifra en la pregunta (ej: "gano 3 millones")
  let salarioDetectado = salarioActual;
  const matchNumero = query.match(/(\d+[\.\d]*)\s*(millon|millones|mil|pesos|cop)?/i);
  if (matchNumero && !salarioDetectado) {
    let num = parseFloat(matchNumero[1].replace(/\./g, ''));
    if (matchNumero[2] && matchNumero[2].toLowerCase().startsWith('millon')) num *= 1000000;
    if (num > 100000) salarioDetectado = num;
  }

  // Buscar coincidencia en la base de conocimiento
  for (const item of BASE_CONOCIMIENTO_LABORAL) {
    for (const kw of item.keywords) {
      if (query.includes(kw)) {
        return item.responder(query, salarioDetectado);
      }
    }
  }

  // Respuesta general contextualizada
  return {
    respuesta: `En el régimen laboral colombiano (Código Sustantivo del Trabajo), todos los derechos de prima, cesantías, vacaciones e indemnizaciones se calculan con base en tu salario mensual devengado y días trabajados.\n\nPara obtener el cálculo exacto de tu caso, te recomendamos usar las pestañas de **Prima de Servicios**, **Horas Extras** o **Liquidación** arriba, donde puedes simular tus valores al centavo según las fórmulas oficiales de ley.`,
    articulo: 'Código Sustantivo del Trabajo de Colombia'
  };
}

// Exportar globalmente
window.SalarioEngine = {
  formatCOP,
  cleanNumber,
  calcularPrima,
  calcularHorasExtras,
  calcularSalarioNeto,
  calcularIndependiente,
  calcularLiquidacion,
  consultarAsesorIA,
  setYear: (y) => { if (LAB_PARAMS[y]) currentYear = y; }
};
