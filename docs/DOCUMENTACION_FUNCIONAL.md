# Documentación Técnica y Funcional del Sistema

## Sistema Generador, Editor y Conversor Retro Pixel Art para Amstrad CPC

---

### 1. Visión General del Proyecto

Esta aplicación es una suite integral de desarrollo y creación gráfica retro diseñada para la generación, retocado, limpieza y conversión de **Sprites Pixel Art** optimizados para el ordenador personal de 8 bits **Amstrad CPC 464 / 6128**.

La plataforma combina inteligencia artificial de vanguardia (Google Gemini API) con un motor procedural local offline, un editor de lienzo píxel a píxel y un convertidor estricto a la paleta de colores y modos de vídeo de la computadora Amstrad CPC (Modo 0, Modo 1 y Modo 2).

---

### 2. Arquitectura del Proyecto

El proyecto está organizado de forma modular para separar las responsabilidades de renderizado UI, backend API, procesamiento de imágenes, simulación de hardware retro y herramientas de edición.

```text
/
├── docs/
│   ├── DOCUMENTACION_FUNCIONAL.md  <-- (Este documento)
│   └── README.md                   <-- Índice de documentación
├── server.ts                       <-- Servidor Express backend (Gemini API Proxy)
└── src/
    ├── App.tsx                     <-- Componente principal y gestor de estado global
    ├── main.tsx                    <-- Punto de entrada de la aplicación React
    ├── types.ts                    <-- Declaraciones de tipos e interfaces TypeScript
    ├── ai/                         <-- Módulo de IA y generación procedural
    │   ├── provider.ts             <-- Gestor de proveedores (Gemini / Mock local)
    │   └── prompt-builder.ts       <-- Constructor de prompts optimizados
    ├── components/                 <-- Componentes UI visuales
    │   ├── AIGeneratorPanel.tsx    <-- Panel de control de generación
    │   ├── CPCConversionsGallery.tsx <-- Galería de conversión a Modos CPC
    │   ├── CPCPreviewBar.tsx       <-- Previsualización de modo de vídeo CPC activo
    │   ├── HeaderBar.tsx           <-- Barra de navegación y estado
    │   ├── HistoryAndStatsPanel.tsx <-- Estadísticas de color y uso de memoria VRAM
    │   ├── PalettePanel.tsx        <-- Paleta interactiva Amstrad CPC (27 colores)
    │   ├── PixelCleanupModal.tsx   <-- Limpiador inteligente de píxeles huérfanos
    │   ├── PixelEditorCanvas.tsx   <-- Lienzo interactivo de edición gráfica
    │   ├── PromptModal.tsx         <-- Inspector de prompts enviados
    │   ├── QuotaNoticeModal.tsx    <-- Notificador modal de límite de cuota API
    │   └── SpriteSheetPanel.tsx    <-- Creador de hojas de sprites y exportador Z80/C
    ├── cpc/                        <-- Especificaciones de Hardware Amstrad CPC
    │   ├── palette.ts              <-- Definición oficial de los 27 colores CPC
    │   └── validation.ts           <-- Validación de límites de hardware por modo
    ├── editor/                     <-- Lógica del editor de lienzo
    │   ├── history.ts              <-- Gestor de deshacer/rehacer (Undo/Redo)
    │   └── tools.ts                <-- Implementación de herramientas de dibujo
    └── image-processing/           <-- Algoritmos de procesamiento gráfico
        ├── cleanup.ts              <-- Filtros de eliminación de ruido y píxeles aislados
        ├── dithering.ts            <-- Tramados (Floyd-Steinberg / Ordered Dithering)
        ├── quantize.ts             <-- Cuantización de color a la paleta CPC
        ├── resize.ts               <-- Escalado Nearest Neighbor
        └── simplify.ts             <-- Simplificación de contraste y bordes
```

---

### 3. Descripción Detallada Módulo por Módulo

---

#### 3.1. Servidor Backend (`server.ts`)
* **Función**: Actúa como proxy seguro entre el navegador web del usuario y la API de Google Gemini (`@google/genai`), protegiendo las credenciales y gestionando las respuestas de generación.
* **Características Clave**:
  * **Integración Gemini SDK**: Utiliza el SDK oficial `@google/genai` con los modelos `gemini-3.1-flash-lite-image` y `gemini-3.6-flash`.
  * **Gestión de Errores de Cuota (429)**: Detecta bloqueos por sobrepaso de peticiones (`RESOURCE_EXHAUSTED` / `429`), interrumpe llamadas secundarias innecesarias para ahorrar recursos y notifica al cliente para conmutar al motor local.
  * **Middleware Vite & Producción**: En desarrollo integra `vite.middlewares` para recarga rápida; en producción sirve la compilación estática bundles en `dist/`.

---

#### 3.2. Módulo de IA y Generación Procedural (`src/ai/`)

##### A. `src/ai/provider.ts`
* **Función**: Orquesta la generación de imágenes mediante el servidor Gemini o mediante el motor local procedural de 8 bits.
* **Motor Mock Procedural Integrado**:
  * Funciona 100% offline en el cliente sin consumir cuota de red.
  * Interpreta automáticamente palabras clave en español e inglés dentro de la descripción introducida por el usuario:
    * **Espadas / Armas** (`espada`, `sword`, `weapon`, `dagger`): Dibuja hojas metálicas pixeladas con guardamanos y empuñadura.
    * **Pociones / Frascos** (`pocion`, `potion`, `frasco`, `bottle`): Dibuja botellas de cristal con líquido de color y reflejos de luz.
    * **Monedas / Tesoros** (`moneda`, `coin`, `cofre`, `chest`, `tesoro`): Dibuja monedas o cofres dorados.
    * **Árboles / Naturaleza** (`arbol`, `tree`, `planta`, `flor`): Dibuja troncos y capas de follaje vegetal.
    * **Calaveras / Monstruos** (`calavera`, `skull`, `fantasma`, `ghost`): Dibuja rostros o esqueletos con ojos brillantes.
    * **Vehículos / Naves** (`coche`, `car`, `nave`, `ship`, `avion`): Dibuja vehículos futuristas o retro.
    * **Mascotas / Animales** (`gato`, `cat`, `perro`, `dog`, `animal`): Dibuja la silueta de la criatura con ojos y orejas.
    * **Héroe / Personaje por Defecto**: Genera la silueta de un guerrero/caballero en 8 bits con casco y armadura.

##### B. `src/ai/prompt-builder.ts`
* **Función**: Transforma la descripción llana del usuario en un prompt estructurado de alta precisión que instruye a Gemini a producir únicamente pixel art centrado, sin sombras suaves ni degradados complejos, acotado a la paleta de colores del Amstrad CPC.

---

#### 3.3. Especificaciones de Hardware Amstrad CPC (`src/cpc/`)

##### A. `src/cpc/palette.ts`
* **Función**: Almacena la paleta fija oficial de **27 colores** del Chip Gate Array del Amstrad CPC.
* **Datos Registrados**: Cada color contiene su ID BASIC (0 a 26), su nombre comercial oficial (ej. *Bright Yellow*, *Velvet Red*, *Pastel Cyan*), su código hexadecimal RGB exacto y su valor de hardware interno.

##### B. `src/cpc/validation.ts`
* **Función**: Verifica la compatibilidad de una imagen con los tres modos de pantalla del Amstrad CPC:
  * **Modo 0**: Resolución 160x200 píxeles, máximo **16 colores** simultáneos. Píxeles de relación 2:1 (ancho doble / "fat pixels").
  * **Modo 1**: Resolución 320x200 píxeles, máximo **4 colores** simultáneos. Píxeles de relación 1:1 (cuadrados).
  * **Modo 2**: Resolución 640x200 píxeles, máximo **2 colores** (monocromo/alto contraste). Píxeles de relación 1:2 (altos).

---

#### 3.4. Procesamiento y Limpieza de Imágenes (`src/image-processing/`)

* **`quantize.ts`**: Mapea los colores de cualquier imagen cargada o generada a los colores más cercanos de la paleta CPC mediante cálculo de distancia de color euclídea en espacio RGB.
* **`dithering.ts`**: Aplica entramados (Floyd-Steinberg u Ordered Matrix Dithering) para crear la ilusión de tonalidades intermedias sin violar el límite de colores del modo.
* **`cleanup.ts`**: Detecta y elimina píxeles huérfanos aislados ("stray pixels"), suprime ruido de fondo y suaviza esquinas en diagonal para lograr acabados gráficos profesionales.
* **`simplify.ts` & `resize.ts`**: Escala la imagen cargada a las dimensiones de sprite deseadas utilizando muestreo por vecino más cercano (*Nearest Neighbor*), evitando desenfoques o antialiasing no deseado.

---

#### 3.5. Núcleo del Editor de Canvas (`src/editor/` y `PixelEditorCanvas.tsx`)

##### A. `src/editor/tools.ts`
* **Herramientas de Dibujo Disponibles**:
  * **Pincel / Lápiz**: Pinta píxeles individuales o trazos continuos.
  * **Goma de Borrar**: Transforma píxeles a transparente o color de fondo.
  * **Recipiente de Pintura (Relleno / Flood Fill)**: Algoritmo de relleno por inundación para regiones contiguas del mismo color.
  * **Cuentagotas (Eyedropper)**: Selecciona el color de cualquier píxel sobre el lienzo.
  * **Selección Rectangular**: Aísla áreas para moverlas o duplicarlas.
  * **Transformaciones Espejo y Rotación**: Volteo horizontal/vertical y rotación de 90 grados.

##### B. `src/editor/history.ts`
* **Gestor Undo / Redo**: Registra copias inmutables de los estados del lienzo en una pila con límite configurable, permitiendo deshacer y rehacer cualquier modificación de forma instantánea.

##### C. `src/components/PixelEditorCanvas.tsx`
* **Lienzo Interactivo**: Interfaz interactiva construida con HTML5 Canvas que ofrece zoom con rueda de ratón, desplazamiento (pan), cuadrícula de píxeles visible (Pixel Grid) y guía visual con la relación de aspecto del modo Amstrad CPC activo.

---

#### 3.6. Componentes de la Interfaz de Usuario (`src/components/`)

* **`HeaderBar.tsx`**: Encabezado superior con la identidad del sistema, indicador de estado de la API y accesos rápidos a la documentación e información del sistema.
* **`AIGeneratorPanel.tsx`**: Controles para ingresar prompts, seleccionar entre el motor Gemini o el motor Mock local, configurar la resolución objetivo y generar 4 variantes de candidato de sprite.
* **`PalettePanel.tsx`**: Gestor de la paleta activa de 16, 4 o 2 colores seleccionados. Permite asignar o intercambiar rápidamente los índices de tinta del Amstrad CPC.
* **`CPCPreviewBar.tsx` & `CPCConversionsGallery.tsx`**: Muestra la simulación de cómo se verá el sprite en una pantalla CRT de Amstrad CPC en Modo 0, Modo 1 y Modo 2, permitiendo conmutar entre monitores a color (CTM644) o de fósforo verde (GT65).
* **`PixelCleanupModal.tsx`**: Interfaz modal para la ejecución interactiva de algoritmos de eliminación de ruido y pulido de bordes en el sprite actual.
* **`SpriteSheetPanel.tsx`**: Herramienta de composición de secuencias de animación. Permite agrupar múltiples sprites en una hoja y exportar el resultado a:
  * **Ensamblador Z80**: Declaraciones `DB` (Data Bytes) codificadas en memoria de vídeo Amstrad CPC.
  * **Lenguaje C**: Arrays de bytes organizados para compiladores como SDCC.
  * **BASIC**: Sentencias `DATA` para cargar sprites en programas Amstrad BASIC.
  * **PNG / Sprite Sheet**: Archivo de imagen transparente listo para motores de videojuegos modernos.
* **`HistoryAndStatsPanel.tsx`**: Panel analítico con la distribución porcentual del uso de colores y el cálculo exacto de bytes ocupados en la memoria RAM del ordenador retro.
* **`QuotaNoticeModal.tsx`**: Notificador modal que salta cuando la API de Gemini alcanza el límite de cuotas de llamadas por minuto/día, ofreciendo la transición transparente al motor procedural sin interrumpir el flujo de trabajo del usuario.

---

### 4. Flujo de Trabajo Típico del Usuario

1. **Creación o Carga de Imagen**:
   * El usuario introduce una descripción en el panel de IA (ej. *"espada de fuego mágica"*) o carga una imagen desde su equipo.
2. **Selección del Candidato**:
   * El usuario visualiza los 4 candidatos generados (vía Gemini o mediante el motor local Mock) y selecciona su preferido.
3. **Reducción y Adaptación CPC**:
   * La imagen pasa por la etapa de cuantización a la paleta oficial Amstrad CPC y se adapta al modo de vídeo deseado (Modo 0, Modo 1 o Modo 2).
4. **Edición Píxel a Píxel y Limpieza**:
   * El usuario retoca el sprite en el editor de lienzo utilizando lápiz, bote de pintura, o aplica el filtro de limpieza de píxeles aislados.
5. **Exportación**:
   * El usuario genera la hoja de sprites (*Sprite Sheet*) y copia el código binario generado en **Ensamblador Z80** o **C** para incluirlo directamente en su juego de Amstrad CPC.
