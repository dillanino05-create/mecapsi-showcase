"""
MecaPsi · muestra ilustrativa — descriptores cinemáticos básicos del cursor

Muestra el tipo de cálculo que hay detrás de la telemetría del ratón: velocidad,
aceleración, irregularidad (jitter) y cambios bruscos de dirección. Son operaciones
estándar de procesamiento de señales.

No incluye los índices compuestos, los pesos, los umbrales ni los modelos de IA de
MecaPsi, que forman parte del núcleo privado. Los resultados son DESCRIPTIVOS:
MecaPsi nunca emite diagnósticos; la interpretación corresponde al profesional.

© 2026 Autores de MecaPsi. Todos los derechos reservados. Solo lectura.
"""
from __future__ import annotations
import numpy as np


def descriptores(x: np.ndarray, y: np.ndarray, t_ms: np.ndarray, giro_deg: float = 45.0) -> dict:
    """x, y en píxeles; t_ms en milisegundos (serie muestreada a ~60 Hz)."""
    dt = np.diff(t_ms) / 1000.0
    dt[dt <= 0] = np.nan
    dx, dy = np.diff(x), np.diff(y)

    velocidad = np.hypot(dx, dy) / dt                 # px/s
    aceleracion = np.abs(np.diff(velocidad)) / dt[1:]  # px/s²

    # dirección de cada tramo (sobre la trayectoria suavizada, para no contar ruido
    # del sensor como giros) y cambios angulares entre tramos consecutivos
    k = np.ones(5) / 5
    sx, sy = np.convolve(x, k, "same"), np.convolve(y, k, "same")
    ang = np.degrees(np.arctan2(np.diff(sy), np.diff(sx)))
    giro = np.abs((np.diff(ang) + 180) % 360 - 180)
    moviendose = velocidad[1:] > 5                     # ignora micro-ruido en reposo
    giros_bruscos = int(np.sum((giro > giro_deg) & moviendose))

    duracion_s = (t_ms[-1] - t_ms[0]) / 1000.0
    return {
        "velocidad_media_px_s": float(np.nanmean(velocidad)),
        "velocidad_p95_px_s": float(np.nanpercentile(velocidad, 95)),
        "jitter_px_s2": float(np.nanstd(aceleracion)),            # irregularidad del movimiento
        "giros_bruscos_por_s": giros_bruscos / max(duracion_s, 1e-9),
        "tiempo_quieto_pct": float(np.mean(velocidad < 5) * 100),  # pausas / vacilación
    }


if __name__ == "__main__":
    # Demostración con una trayectoria sintética (no son datos de ninguna persona)
    rng = np.random.default_rng(0)
    t = np.arange(0, 5000, 1000 / 60)
    x = 400 + 300 * np.sin(t / 900) + rng.normal(0, 1.5, t.size)
    y = 300 + 150 * np.cos(t / 700) + rng.normal(0, 1.5, t.size)
    for k, v in descriptores(x, y, t).items():
        print(f"{k:>24}: {v:8.2f}")
