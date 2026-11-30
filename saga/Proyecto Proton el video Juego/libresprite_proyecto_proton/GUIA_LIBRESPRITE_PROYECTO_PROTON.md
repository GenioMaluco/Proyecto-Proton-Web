# 🎨 Guía Maestra de LibreSprite para Proyecto Protón

En esta carpeta tienes **todo el universo visual del videojuego *Proyecto Protón* unificado en proyectos nativos de LibreSprite (`.ase` y `.aseprite`)**, con **capas separadas (Layers)**, **13 fotogramas de animación (Frames)**, **etiquetas de línea de tiempo (Tags)** y la **Paleta Oficial de 64 Colores del Canon (`.gpl`)**.

---

## 📂 1. Archivos Listos para Abrir en LibreSprite

1. **🌟 Proyecto Maestro Todo-en-Uno (Todos los Sprites del Repo en un solo archivo)**:
   * [`Proyecto_Proton_MASTER_Todo_En_Uno.ase`](Proyecto_Proton_MASTER_Todo_En_Uno.ase) *(también disponible como `.aseprite` y en `godot4_proyecto_proton/assets/libresprite/`)*
   * **Dimensiones**: `560 × 260 px` con cuadrícula configurada a `56 × 56 px`.
   * **Contenido por Filas**:
     * **Filas 1 y 2 (Celdas 1 a 20)**: Los **20 Personajes Canónicos del Libro 1** (*Cisco, Nawa, Gil, Don Paco, Rey Curré, Droid, Loky, Pipo/Ramsés II, Shilea, Tamanco, Doctor Miranda, Obstetra Rodríguez, Cristóbal Colón, Dulcehe, Quepoa, Chamanes, Tribu Diquís, Españoles, La Banshee, Guardián del Norte*).
     * **Fila 3 (Izquierda)**: Las **4 Criaturas del Hospital Nocturno** (*Voladora, Rastrera, Saltarina y Jefe Guardián Espectral*).
     * **Fila 3 (Derecha)**: Los **Objetos del Hospital** (*Vehículo Blanco de Escape, Incubadora Neonatal con el Bebé, Armero Médico, Camilla con Portasueros, Bloque `[?]`, Moneda de Oro y Orbe de Energía*).
     * **Fila 4**: Los **Efectos FX** (*Trozo de Gema Blanca `crystal-shard`, Escudo de Defensa, Impacto de Salto y `Tractor-Beam`*).

2. **🧍 Proyectos Individuales por Personaje (`56 × 56 px` listos para exportar a Godot 4)**:
   * Carpeta: [`personajes_individuales_ase/`](personajes_individuales_ase/) (`cisco.ase`, `don_paco.ase`, `droid.ase`, `nawa.ase`, `gil.ase`, `loky.ase`, etc.).
   * Ideales cuando quieres trabajar a pantalla completa sobre un único personaje y exportar directamente su hoja `.sheet.png` para Godot 4.

3. **🎨 Paleta de Colores Oficial del Canon**:
   * [`Paleta_Canon_Proyecto_Proton.gpl`](Paleta_Canon_Proyecto_Proton.gpl) (64 colores organizados por las 8 Gemas del Arcoíris, tonos de piel, bata blanca y cabello rubio platino de Cisco).

---

## 🧅 2. Cómo están organizadas las Capas (Layers) en LibreSprite

Cuando abras `Proyecto_Proton_MASTER_Todo_En_Uno.ase` en LibreSprite, verás en la parte inferior la **Línea de Tiempo (`Tab`)** con **9 capas independientes** que puedes encender/apagar con el icono del **ojo (`👁️`)**:

| Capa | Nombre en LibreSprite | Para qué sirve |
| :---: | :--- | :--- |
| **0** | `00_Fondo_Oscuro_Ocultable` | Fondo oscuro `#08111e` para ver con claridad la bata blanca de Cisco, el vehículo blanco y los brillos. **Apágala (`👁️`) antes de exportar tu `.png` final con transparencia.** |
| **1** | `01_Guia_Celdas_y_Suelo_56x56` | Cuadrícula de `56×56 px` y **línea turquesa del suelo (`y = 50`)** para que ningún personaje ni objeto quede flotando. |
| **2** | `02_20_Personajes_Cuerpo_Base` | Los cuerpos animados de los 20 personajes **sin armas**, listos para usar como maniquí o plantilla anatómica (*base template*). |
| **3** | `03_Accesorios_Gafas_Cisco_Cabello` | Gafas tecnológicas en la frente de Cisco, mechones rubios, ojo azul, lunar y solapas en una capa aparte para que puedas probar distintos peinados, cascos o máscaras sin borrar la cara. |
| **4** | `04_Armas_y_Reliquias_Separadas` | Todas las armas (*Esfera Diquís, Espada, Bastón Chamán, Arco, Lanza, Blaster, Machete, Garras*) separadas del cuerpo. Puedes ocultarlas, cambiarles la forma o dibujar armas nuevas en la mano. |
| **5** | `05_Criaturas_Hospital_Nocturno` | Las criaturas voladoras, rastreras, saltarinas y el jefe del hospital. |
| **6** | `06_Objetos_Vehiculo_Incubadora_Hospital` | El Vehículo Blanco, la Incubadora del Bebé, el Armero, la Camilla, el Bloque `[?]`, las Monedas y Orbes. |
| **7** | `07_Efectos_FX_GemaBlanca_Escudo_Beam` | Los efectos especiales de la Gema Blanca, Escudo, Impacto y Tractor-Beam. |
| **8** | `08_MI_CAPA_CUSTOM_DIBUJA_AQUI` | **Tu capa limpia de dibujo.** Dibuja aquí encima tus propios detalles usando las capas inferiores como guía sin temor a dañar el sprite original. |

---

## 💡 3. Recomendaciones para Disfrutar Creando tus Propios Sprites sobre estas Plantillas

1. **Técnica del «Maniquí / Calco en Capa Superior» (La forma más divertida y sin frustración)**:
   * En lugar de empezar desde un lienzo en blanco, baja la opacidad de la capa `02_20_Personajes_Cuerpo_Base` al **50%** en LibreSprite y selecciona la capa superior `08_MI_CAPA_CUSTOM_DIBUJA_AQUI`.
   * El esqueleto ya tiene resueltas las proporciones difíciles (dónde van los pies en cada paso de carrera, la inclinación del torso al hacer *Dash* o el salto). Tú solo te concentras en lo divertido: **dibujar la ropa, la máscara de zorro de Nawa, las cicatrices de Loky, el brillo de las Gemas o nuevas armas**.
2. **Usa la Piel de Cebolla (*Onion Skin* — Tecla `F3` en LibreSprite)**:
   * Al activar el icono de **Onion Skin** en la línea de tiempo, LibreSprite te muestra en sombra transparente el fotograma anterior y el siguiente. Así, cuando edites un mechón de cabello o una capa en el Frame 1 (`Idle`), verás exactamente cuántos píxeles moverlo en el Frame 2 para que el movimiento se sienta vivo.
3. **Regla de Oro de los 3 Tonos por Material (Luz, Medio, Sombra)**:
   * Para que el pixel-art se vea limpio y profesional a `56×56 px`, evita usar demasiados degradados. Usa **3 tonos de la paleta incluida** para cada parte:
     * **1 tono base** (ej. blanco grisáceo `#e2e8f0` para la bata de Cisco),
     * **1 tono de luz arriba/frente** (`#ffffff` o borde cian `#7dd3fc`),
     * **1 tono de sombra abajo/atrás** (`#94a3b8`).
4. **Silueta Primero, Detalles Después**:
   * En juegos 2D, lo que hace que un personaje sea inolvidable es su **silueta** (como los mechones despeinados y gafas de Cisco, las orejas y cola de jaguar de Loky o el sombrero/corona de Don Paco). Exagera 1 o 2 píxeles los rasgos clave de la cabeza y el arma: un ojo de `2×2 px` con `1 px` de brillo blanco da mucha más expresión que una cara recargada.
5. **Atajos Esenciales de LibreSprite para Fluir Rápido**:
   * `B`: Lápiz de 1 píxel · `E`: Borrador · `I` (o `Alt + Clic`): Cuentagotas para tomar cualquier color del lienzo.
   * `G`: Cubo de pintura (marca la casilla *"Contiguous"* arriba; si la desmarcas, puedes **cambiar un color entero del traje en todo el personaje con un solo clic**).
   * `Enter`: Reproducir / Pausar la animación en vivo mientras dibujas.
   * `Ctrl + Shift + S` (*File → Export Sprite Sheet*): Exportar tu hoja `.sheet.png` horizontal (`13 columnas × 1 fila`) directamente a `saga/Proyecto Proton el video Juego/godot4_proyecto_proton/assets/sprites/personajes/` para ver tus cambios al instante en **Godot 4**.
