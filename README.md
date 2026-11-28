<div align="center">

<img src="assets/banner.jpg" alt="MecaPsi — La máquina mide. El psicólogo decide." width="100%">

# MecaPsi

**Plataforma web de evaluación neuropsicológica digital**
*La máquina mide. El psicólogo decide.*

![Estado](https://img.shields.io/badge/estado-en%20desarrollo-62d6f2?style=flat-square)
![Pruebas](https://img.shields.io/badge/pruebas-12%20adultos%20%C2%B7%2010%20ni%C3%B1os-a78bfa?style=flat-square)
![Registro](https://img.shields.io/badge/software-registrado%20DNDA-f0a3c4?style=flat-square)
![Hecho en](https://img.shields.io/badge/hecho%20en-Colombia-f6c177?style=flat-square)

[Demo en video](#-demo) · [Cómo funciona](#-cómo-funciona) · [Pruebas](#-pruebas) · [Telemetría](#-telemetría-de-la-sesión) · [Arquitectura](#-arquitectura) · [Ética](#-principios)

</div>

---

> [!IMPORTANT]
> **MecaPsi es una herramienta de contexto, nunca de diagnóstico.** Registra con precisión *cómo* responde una persona durante una prueba; la interpretación clínica y cualquier diagnóstico corresponden siempre al profesional de la psicología.

## 🎬 Demo

<div align="center">
  <img src="assets/demo.gif" alt="Recorrido por MecaPsi: idea central, catálogo, telemetría, pruebas, informe y guardado" width="100%">
  <br>
  <sub>Recorrido de 37 s · <a href="assets/mecapsi_demo.mp4">ver en MP4 (720p, con sonido)</a></sub>
</div>

## 💡 ¿Qué es MecaPsi?

Las pruebas neuropsicológicas en papel registran *qué* respondió la persona. MecaPsi las lleva al computador y además registra **cómo** respondió: cuánto dudó antes de cada clic, cómo se movió la mano, hacia dónde miraba y si se distrajo. Todo eso queda como **contexto** para el psicólogo, en un informe descriptivo y ordenado.

| | En papel | Con MecaPsi |
|---|---|---|
| Tiempos de reacción | Cronómetro manual | Precisión de milisegundos, ensayo por ensayo |
| Calificación | Manual, propensa a errores | Automática y reproducible |
| Proceso de respuesta | Invisible | Ratón a 60 Hz, mirada, parpadeo y foco de la ventana |
| Seguimiento | Comparar hojas | Comparación entre sesiones de la misma persona |
| Decisión clínica | Psicólogo | **Psicólogo** (eso no cambia) |

## ⚙️ Cómo funciona

Todas las pruebas siguen el mismo camino:

```mermaid
flowchart LR
    A["👤 Datos del<br/>evaluado"] --> B["📖 Instrucciones<br/>escritas y habladas"]
    B --> C["🧪 Práctica<br/>corta"]
    C --> D["⏱️ Prueba<br/>ensayo por ensayo"]
    D --> E["📊 Informe<br/>descriptivo"]
    D -. "en segundo plano" .-> T["🖱️ Ratón 60 Hz<br/>👁️ Mirada · parpadeo<br/>🪟 Foco de ventana"]
    T -.-> E
    E --> F["🧠 El psicólogo<br/>interpreta y decide"]
    style F fill:#62d6f2,color:#060a13,stroke:#62d6f2
```

## 🧪 Pruebas

### Adultos · 12 pruebas en 4 dominios

| Dominio | Prueba | Paradigma de referencia | Qué describe |
|---|---|---|---|
| Atención | **Líneas Cruzadas** | Cancelación *(prueba original de MecaPsi)* | Atención selectiva y fatiga página a página |
| Atención | **Atención Sostenida** | SART | Atención sostenida y control de impulsos |
| Atención | **Vigilancia Psicomotora** | PVT | Alerta sostenida y lapsos de atención |
| Funciones ejecutivas | **Clasificación de Cartas** | Clasificación con cambio de regla | Flexibilidad cognitiva y perseveración |
| Funciones ejecutivas | **Palabra y Color** | Stroop | Control inhibitorio e interferencia |
| Funciones ejecutivas | **Señal de Alto** | Stop-signal adaptativo | Frenar una respuesta ya iniciada |
| Funciones ejecutivas | **Rutas A·B** | Trazado de rutas | Velocidad visomotora y alternancia |
| Memoria | **Bloques de Corsi** | Span visoespacial (directo, inverso, dual) | Memoria visoespacial y de trabajo |
| Memoria | **Memoria N-atrás** | N-back | Memoria de trabajo con carga creciente |
| Memoria | **Lista de Palabras** | Aprendizaje verbal (inmediato y diferido) | Aprendizaje y memoria verbal |
| Velocidad y motricidad | **Clave de Símbolos** | Sustitución dígito-símbolo | Velocidad de procesamiento |
| Velocidad y motricidad | **Golpeteo Digital** | Finger tapping | Velocidad motora fina y lateralidad |

> Las pruebas son implementaciones propias de paradigmas de uso común en investigación: el código, la interfaz, los gráficos, los textos y la lógica de calificación fueron desarrollados por los autores.

### Niños · Bright Minds

Un mundo de juegos para evaluar a niños sin que se sienta como un examen: *Bloques Mágicos · Corazones y Flores · Peces en Fila · Día y Noche · Zoológico Atento · Cartas que Cambian · Caza de Figuras · Números Viajeros · Torre de Colores · Exploradores*, con informe para el profesional y para la familia.

## 📡 Telemetría de la sesión

Mientras la persona responde, MecaPsi registra en silencio señales que en papel se pierden. La cámara y la grabación de pantalla son **opcionales** y requieren permiso explícito.

<img src="assets/charts/trayectoria_raton.png" alt="Trayectoria del ratón coloreada por velocidad, con los clics sobre estímulos" width="100%">

<img src="assets/charts/curva_fatiga.png" alt="Porcentaje de aciertos y ritmo por página, con una caída final por fatiga" width="100%">

### Contexto, no diagnóstico

La sección **Contexto de la sesión** alinea cada ensayo con la mirada, el ratón y el foco de la ventana. Por ejemplo, muestra si un error coincidió con que la persona miraba fuera de la pantalla.

<img src="assets/charts/contexto_sesion.png" alt="Línea de tiempo con tiempos de reacción, errores, movimiento del ratón, mirada fuera de pantalla y pérdida de foco" width="100%">

<sub>Las gráficas usan datos sintéticos de demostración; no corresponden a ninguna persona.</sub>

## 🖼️ Galería

| | |
|---|---|
| <img src="assets/screenshots/01_portada.jpg" alt="Portada de MecaPsi con cerebro 3D"> Portada con cerebro 3D interactivo | <img src="assets/screenshots/02_panel.jpg" alt="Panel del psicólogo"> Panel del psicólogo |
| <img src="assets/screenshots/03_catalogo.jpg" alt="Catálogo de pruebas"> Catálogo por dominio y baterías | <img src="assets/screenshots/04_lineas_cruzadas.jpg" alt="Instrucciones de Líneas Cruzadas"> Líneas Cruzadas: instrucciones |
| <img src="assets/screenshots/05_bloques_corsi.jpg" alt="Bloques de Corsi"> Bloques de Corsi: práctica | <img src="assets/screenshots/06_clasificacion_cartas.jpg" alt="Clasificación de Cartas"> Clasificación de Cartas |
| <img src="assets/screenshots/07_palabra_color.jpg" alt="Palabra y Color"> Palabra y Color | <img src="assets/screenshots/08_rutas_ab.jpg" alt="Rutas A-B"> Rutas A·B |
| <img src="assets/screenshots/09_informe.jpg" alt="Informe descriptivo"> Informe descriptivo | <img src="assets/screenshots/10_contexto_sesion.jpg" alt="Contexto de la sesión"> Contexto de la sesión y seguimiento |

<sub>Capturas con un paciente de demostración.</sub>

## 🏗️ Arquitectura

```mermaid
flowchart TB
    subgraph Cliente["🌐 Navegador del evaluado"]
        SPA["Aplicación web<br/>JavaScript · HTML · CSS"]
        GL["Escena 3D<br/>WebGL"]
        FM["Análisis facial<br/>en el navegador"]
        TEL["Telemetría<br/>ratón 60 Hz · foco"]
    end
    subgraph Servidor["🐍 API"]
        API["FastAPI"]
        IA["Modelos MLP<br/>Keras / TensorFlow<br/>perfiles descriptivos"]
        XL["Reportes<br/>Excel / CSV"]
    end
    subgraph Datos["🔐 Datos"]
        DB[("PostgreSQL<br/>seguridad por fila")]
        AUTH["Autenticación"]
    end
    SPA --> API
    TEL --> SPA
    FM --> SPA
    API --> IA
    API --> XL
    API --> DB
    SPA --> AUTH
    AUTH --> DB
```

- **Guardado resistente:** si el servidor falla, la evaluación se reintenta, se guarda en el equipo y se envía sola después. La pantalla nunca dice «guardado» si no lo está.
- **Aislamiento:** cada psicólogo solo ve a sus propios pacientes (políticas de seguridad por fila en la base de datos). El registro público está cerrado.
- **Exportación:** informes descriptivos con gráficas, Excel y CSV.

## 🧭 Principios

1. **Nunca reemplaza al psicólogo.** MecaPsi describe; el profesional interpreta y decide.
2. **Precisión antes que promesas.** Donde una prueba aún no tiene normas propias, el informe lo dice y reporta el desempeño tal cual.
3. **Privacidad por diseño.** Cámara y pantalla son opcionales, con consentimiento; los datos de cada profesional están aislados.
4. **Transparencia.** Cada número del informe explica qué significa.

## 📂 Qué hay en este repositorio

Este repositorio es una **vitrina**: muestra qué es MecaPsi y cómo piensa, sin publicar la plataforma.

```
assets/      banner, demo (GIF y MP4), capturas y gráficas
samples/     fragmentos ilustrativos (solo lectura)
  telemetry/   idea del muestreo del cursor a 60 Hz (JavaScript)
  analysis/    descriptores cinemáticos básicos (Python)
  report/      forma general de una sesión (JSON con datos ficticios)
```

El código fuente completo, los modelos de IA, los criterios de calificación y los datos **no** forman parte de este repositorio.

## 🎓 Investigación y reconocimientos

- Ponencia aceptada en el congreso **CIITEC-USAM 2026**.
- Software registrado ante la **Dirección Nacional de Derecho de Autor de Colombia** (2026).

## 👥 Autores

**Dilan Alejandro Lamus Pabón** · [![ORCID](https://img.shields.io/badge/ORCID-0009--0000--4076--5575-a6ce39?style=flat-square&logo=orcid&logoColor=white)](https://orcid.org/0009-0000-4076-5575)

Desarrollado en Colombia. Para citar este trabajo, usa el botón **«Cite this repository»** (archivo [CITATION.cff](CITATION.cff)).

## 📄 Licencia

© 2026 Autores de MecaPsi. **Todos los derechos reservados.** Contenido publicado solo para lectura; ver [LICENSE](LICENSE). Para colaboraciones académicas o clínicas, abre un *issue* en este repositorio.
