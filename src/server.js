import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const SITE_URL = process.env.SITE_URL || 'https://salario.appzplay.online';
const ADSENSE_ID = process.env.ADSENSE_CLIENT_ID || 'ca-pub-4726347306057517';

// Configuración EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware de archivos estáticos
app.use(express.static(path.join(__dirname, '..', 'public')));

// Variables globales para las vistas
app.use((req, res, next) => {
  res.locals.siteUrl = SITE_URL;
  res.locals.adsenseId = ADSENSE_ID;
  res.locals.currentPath = req.path;
  next();
});

// Healthcheck para Docker y Coolify
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', uptime: process.uptime() });
});

// 1. Portada Principal (Dashboard de Herramientas Laborales)
app.get('/', (req, res) => {
  res.render('index', {
    title: 'Salario AppzPlay — Calculadora Laboral de Colombia (Prima, Salario Neto y Liquidación)',
    description: 'Calcula gratis tu Prima Navideña de Diciembre, Salario Neto con descuentos de ley y Liquidación laboral completa en Colombia según el Código Sustantivo del Trabajo.'
  });
});

// 2. Landing Específica: Prima Navideña y de Junio
app.get('/prima', (req, res) => {
  res.render('prima', {
    title: 'Calcular Prima Navideña 2026 en Colombia — Calculadora Oficial',
    description: 'Calcula cuánto te corresponde de Prima de Servicios en Diciembre o Junio en Colombia con base en tu salario y días trabajados. 100% oficial y gratuito.'
  });
});

// 3. Landing Específica: Liquidación Laboral
app.get('/liquidacion', (req, res) => {
  res.render('liquidacion', {
    title: 'Calculadora de Liquidación Laboral en Colombia — Cesantías, Prima y Vacaciones',
    description: 'Simula el valor exacto de tu liquidación laboral al finalizar tu contrato en Colombia. Cálculo detallado de cesantías, intereses, prima y vacaciones.'
  });
});

// 4. Landing Específica: Salario Neto
app.get('/salario-neto', (req, res) => {
  res.render('neto', {
    title: 'Calculadora de Salario Neto en Colombia — Descuentos de Salud y Pensión',
    description: 'Descubre cuánto te queda libre de salario en tu quincena y al mes tras deducir salud, pensión, fondo de solidaridad y sumar el auxilio de transporte.'
  });
});

// 5. Módulo Educativo: Nómina, Salario y Derechos Laborales
app.get('/educacion', (req, res) => {
  res.render('educacion', {
    title: 'Educación Laboral Colombia — Qué es Nómina, Salario e Infografías Explicativas',
    description: 'Aprende qué es una nómina, qué constituye salario, las 4 fechas clave del calendario laboral de Colombia e infografías para entender tu colilla de pago.'
  });
});

// 5. Guías Editoriales de Alto Valor (Para Google AdSense y SEO)
app.get('/guias/como-calcular-prima-diciembre', (req, res) => {
  res.render('guias/como-calcular-prima-diciembre', {
    title: '¿Cómo calcular la Prima de Navidad en Colombia? Fechas, fórmulas y multas',
    description: 'Aprende la fórmula legal del Código Sustantivo del Trabajo para calcular tu prima antes del 20 de diciembre y qué hacer si tu empleador no te paga a tiempo.'
  });
});

app.get('/guias/liquidacion-despido-colombia', (req, res) => {
  res.render('guias/liquidacion-despido-colombia', {
    title: 'Liquidación por despido en Colombia: Con justa y sin justa causa',
    description: 'Guía completa sobre cómo se calcula la indemnización por despido injustificado según el tipo de contrato (término fijo o indefinido).'
  });
});

app.get('/guias/cesantias-intereses-febrero', (req, res) => {
  res.render('guias/cesantias-intereses-febrero', {
    title: 'Cesantías e Intereses de Cesantías en Colombia: Fechas límite y cálculo',
    description: 'Todo sobre el pago de intereses a las cesantías en enero (12%) y la consignación en el fondo de cesantías antes del 14 de febrero.'
  });
});

// Iniciar servidor
app.listen(PORT, '0.0.0.0', () => {
  console.log(`💼 Salario AppzPlay activo en http://0.0.0.0:${PORT}`);
});
