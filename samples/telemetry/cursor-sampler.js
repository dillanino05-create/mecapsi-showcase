/**
 * MecaPsi · muestra ilustrativa — muestreo del cursor a la frecuencia de refresco (~60 Hz)
 *
 * Fragmento didáctico que muestra la IDEA de cómo MecaPsi registra el movimiento del ratón
 * en segundo plano mientras el evaluado responde. No es el código de producción:
 * la segmentación por ensayo, la sincronización con estímulos, la calidad de señal
 * y la persistencia viven en el núcleo privado de la plataforma.
 *
 * © 2026 Autores de MecaPsi. Todos los derechos reservados. Solo lectura.
 */

export function crearMuestreadorCursor(objetivo = window) {
  let ultimo = null;      // última posición conocida (los eventos llegan a ritmo irregular)
  let muestras = [];      // { x, y, t }  t en milisegundos de alta resolución
  let activo = false;
  let raf = 0;

  const alMover = (e) => { ultimo = { x: e.clientX, y: e.clientY }; };

  // Se toma UNA muestra por fotograma: la serie queda equiespaciada en el tiempo,
  // lo que simplifica calcular velocidad y aceleración después.
  const tick = (t) => {
    if (!activo) return;
    if (ultimo) muestras.push({ x: ultimo.x, y: ultimo.y, t });
    raf = requestAnimationFrame(tick);
  };

  return {
    iniciar() {
      if (activo) return;
      activo = true; muestras = [];
      objetivo.addEventListener('pointermove', alMover, { passive: true });
      raf = requestAnimationFrame(tick);
    },
    detener() {
      activo = false;
      cancelAnimationFrame(raf);
      objetivo.removeEventListener('pointermove', alMover);
      return muestras;    // se entrega al análisis cinemático (ver samples/analysis)
    },
  };
}
