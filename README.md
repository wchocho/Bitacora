# Bitácora

Bitácora es una aplicación web local para registrar trabajo, ordenar pendientes, conservar notas y reuniones, guardar recursos frecuentes y preparar un resumen semanal listo para compartir.

Está construida únicamente con HTML, CSS y JavaScript. No necesita instalación, servidor, cuenta ni dependencias externas.

## Qué permite hacer

- Registrar actividades realizadas, en curso o bloqueadas.
- Gestionar pendientes y vincularles trabajo realizado.
- Guardar reuniones, notas internas y pendientes surgidos de ellas.
- Organizar la información por espacios, temas y subtemas.
- Mantener un catálogo buscable de sistemas, documentos y enlaces frecuentes.
- Consultar estadísticas por semana, mes o año.
- Generar automáticamente un borrador del informe semanal.
- Exportar e importar toda la información mediante un respaldo JSON.
- Recuperar el último guardado automático local.

## Inicio rápido

1. Descargá o cloná este repositorio.
2. Abrí `index.html` con un navegador moderno.
3. Elegí o creá un espacio de trabajo.
4. Registrá una actividad, un pendiente o una reunión.

También podés servir la carpeta localmente:

```bash
python -m http.server 8000
```

Después abrí `http://localhost:8000`.

## Manual de uso

### Espacios

Los espacios separan ámbitos distintos, por ejemplo trabajo, estudio o asuntos personales. La información de un espacio no aparece dentro de otro.

El selector se encuentra junto al nombre de la aplicación. El botón de tres puntos permite crear, renombrar, archivar y restaurar espacios.

### Trabajo

Usá **Trabajo** para registrar en una línea lo que hiciste. Podés indicar estado, pendiente relacionado, tema, subtema y fecha. Los registros manuales pueden editarse posteriormente. Esta sección alimenta el informe semanal.

### Pendientes

El único dato obligatorio es el título. Opcionalmente podés agregar fecha, descripción, tema y subtema.

Un pendiente puede quedar activo, en espera o terminado. Al terminarlo se genera un registro para que el cierre también aparezca en tu actividad.

### Reuniones

Cada reunión tiene título, fecha y clasificación opcional. Las notas internas aceptan enlaces y no se incluyen en el informe semanal. Desde una reunión podés crear pendientes que heredan su tema y subtema.

### Notas

Las notas sirven para conservar información que no necesariamente representa trabajo realizado. Se pueden fijar, vincular con una reunión, convertir en pendiente o actividad, copiar, editar, archivar y restaurar.

### Recursos

Esta sección reúne sistemas, documentos y herramientas de uso frecuente. Cada recurso admite URL, nombre, descripción, tema, subtema y etiquetas.

La búsqueda contempla todos esos campos. Los favoritos aparecen primero y los recursos abiertos recientemente quedan más accesibles. Si guardás solamente una URL, Bitácora usa el dominio como nombre.

### Categorías

Los temas representan áreas generales y los subtemas agregan detalle. Ambos son opcionales y pertenecen al espacio activo. Conviene empezar con pocos temas y crear subtemas solamente cuando una categoría resulte demasiado amplia.

### Mi semana

El resumen semanal se construye con las actividades registradas, las tareas terminadas y las reuniones. Los temas y subtemas se destacan visualmente para facilitar la revisión.

Antes de copiarlo podés agregar un texto para destacar. Las notas generales y las notas internas de reuniones quedan fuera del informe.

### Estadísticas

Permite consultar el trabajo registrado, reuniones, pendientes terminados y categorías más activas por semana, mes o año. No registra horas ni intenta medir productividad.

## Enlaces dentro de textos

Las direcciones `http://` y `https://` se convierten en enlaces seguros. Para mostrar un texto corto podés usar el botón **Agregar enlace** o escribir:

```text
[Documento de referencia](https://ejemplo.com/documento)
```

La aplicación no interpreta HTML pegado dentro de los campos.

## Atajos de teclado

Los atajos no se ejecutan mientras estás escribiendo en un campo.

| Tecla | Acción |
| --- | --- |
| `T` | Registrar trabajo |
| `P` | Crear un pendiente |
| `R` | Registrar una reunión |
| `N` | Crear una nota |
| `L` | Abrir Recursos |
| `C` | Crear una categoría |
| `S` | Administrar espacios |
| `E` | Abrir Estadísticas |
| `M` | Abrir Mi semana |
| `G` | Descargar un respaldo |
| `/` | Buscar |
| `Ctrl+Z` | Deshacer la última acción |

También se conservan los accesos numéricos `1` a `5` para las secciones principales.

## Datos, privacidad y respaldos

Los datos se guardan en `localStorage`, dentro del perfil y navegador utilizados. No se envían a ningún servidor.

Esto implica que:

- Abrir la aplicación en otro navegador o computadora no mostrará los mismos datos.
- Borrar los datos del navegador puede eliminar la información.
- Publicar o copiar los archivos del proyecto no copia el contenido registrado.

Usá **Datos → Descargar respaldo** o la tecla `G` para generar un archivo JSON. Ese archivo contiene todos los espacios y puede incluir información sensible: no lo publiques en el repositorio.

Bitácora conserva además una copia automática local y permite recuperarla desde el menú **Datos**.

## Estructura del proyecto

```text
index.html          Interfaz y estructura principal
styles.css          Diseño responsive y accesible
app.js              Interacciones, almacenamiento y renderizado
core.js             Normalización, informes y estadísticas
tests/unit.test.cjs Pruebas unitarias del núcleo
```

## Pruebas

Requiere una versión moderna de Node.js:

```bash
node --test tests/unit.test.cjs
```

## Compatibilidad

Se recomienda usar una versión actual de Chrome, Edge, Firefox o Safari. La aplicación funciona en escritorio y dispositivos móviles.

## Licencia

Este proyecto se distribuye bajo la [Licencia MIT](LICENSE).
