# Finder para Windows

Explorador de archivos para Windows diseñado para replicar visual y funcionalmente a **Finder de macOS**, construido con **Electron, React, TypeScript y Vite**.

![Finder para Windows](docs/screenshot.png)

## Características

- **Interfaz fiel a macOS Finder**: barra lateral translúcida (efecto Acrylic de Windows 11), controles de ventana semáforo, barra de herramientas segmentada, pestañas (`Ctrl+T` / `Ctrl+W`), barra de ruta interactiva, barra de estado con espacio disponible y soporte de tema **Claro / Oscuro**.
- **4 vistas completas**:
  - **Iconos (`Ctrl+1`)**: cuadrícula redimensionable, miniaturas nativas y selección por arrastre (marquee).
  - **Lista (`Ctrl+2`)**: columnas ordenables, filas alternadas y triángulos desplegables para explorar subcarpetas inline.
  - **Columnas Miller (`Ctrl+3`)**: navegación horizontal multinivel con panel inspector de vista previa.
  - **Galería (`Ctrl+4`)**: visor principal, tira de miniaturas y panel de metadatos.
- **Vista rápida / Quick Look (`Espacio`)**: previsualización instantánea de imágenes, texto/código, PDF, audio, video y carpetas, navegable con flechas.
- **Integración nativa con Windows**:
  - Unidades locales (`C:\`, etc.) y carpetas especiales del usuario mapeadas a Favoritos + vista `Recientes`.
  - Crear carpeta, renombrado inline (`F2`), copiar/cortar/pegar/duplicar, mover por Drag & Drop, Papelera de Windows (`shell.trashItem`), abrir con apps del sistema, abrir en terminal y actualización en tiempo real (`fs.watch`).
  - Etiquetas de colores estilo macOS y favoritos fijados persistidos localmente.
  - Búsqueda en vivo (`Ctrl+F`) y panel **Obtener información (`Ctrl+I`)**.

## Atajos de teclado

| Atajo | Acción |
| --- | --- |
| `Ctrl+1` / `2` / `3` / `4` | Cambiar vista (Iconos / Lista / Columnas / Galería) |
| `Espacio` | Vista rápida (Quick Look) |
| `Ctrl+I` | Obtener información |
| `Ctrl+T` / `Ctrl+W` | Nueva pestaña / Cerrar pestaña |
| `Ctrl+Shift+N` | Nueva carpeta |
| `F2` | Renombrar elemento seleccionado |
| `Ctrl+C` / `X` / `V` / `D` | Copiar / Cortar / Pegar / Duplicar |
| `Supr` / `Ctrl+Backspace` | Trasladar a la papelera |
| `Ctrl+Shift+.` | Mostrar u ocultar archivos ocultos |
| `Ctrl+F` | Buscar en la carpeta actual |
| `Alt+←` / `Alt+→` / `Alt+↑` | Atrás / Adelante / Carpeta superior |

## Desarrollo y empaquetado

```powershell
pnpm install
pnpm start
```

Para generar los ejecutables de Windows (`Finder-Portable-*.exe` y `Finder-Setup-*.exe` en `release/`):

```powershell
pnpm run pack:exe
```

## Arquitectura

- `electron/main.ts`: ventana frameless con Acrylic, IPC y watcher `fs.watch`.
- `electron/fsService.ts`: acceso al sistema de archivos de Windows, unidades, búsqueda, operaciones CRUD, miniaturas y metadatos locales.
- `electron/preload.ts`: bridge tipado (`window.finder`) con `contextIsolation`.
- `src/store/useFinderStore.ts`: estado global (pestañas, historial, selección, portapapeles, vistas, orden y etiquetas).
- `src/components/`: `Sidebar`, `TitleToolbar`, `PathBar`, `StatusBar`, `ContextMenu`, `QuickLookModal`, `InfoModal`, `FileIcon` y vistas `IconView`, `ListView`, `ColumnView`, `GalleryView`.
