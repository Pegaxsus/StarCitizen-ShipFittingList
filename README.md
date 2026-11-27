# StarCitizen-ShipFittingList

Matriz de consulta en modo oscuro. Las filas contienen las naves, vehículos y otras entradas de la hoja. Las columnas corresponden a las anfitrionas y, cuando procede, a sus zonas.

## Abrir en local

Abre `index.html` con doble clic desde esta carpeta. También puedes servir la carpeta como sitio estático. La matriz funciona sin conexión y los enlaces a fuentes se abren en el navegador.

Pulsa una cabecera de fila o de columna para centrar la consulta en esa nave o vehículo. Usa la leyenda para filtrar por estado y pulsa una celda para ver el detalle. Con el teclado, entra en la tabla con Tab, navega entre celdas con las flechas y abre el detalle con Intro.

## Mantener los datos

`data/compatibility.js` contiene la importación de `master.xlsx`, hoja `Hoja1`, con la etiqueta de versión `LIVE 4.10.3` que figura en el archivo. Para actualizar los datos, edita ese archivo, comprueba el resultado en local y revisa el cambio en GitHub Desktop antes de publicarlo.

- `hosts` contiene las columnas de anfitrionas, indexadas por `id`. Los identificadores iniciales son las letras de columna del Excel.
- `rows` contiene las filas. Cada entrada de `results` usa el identificador de una anfitriona como clave y la tupla `[valor, color, fuente opcional]` como dato. Una entrada ausente también se presenta como celda vacía.
- Las explicaciones específicas se pueden guardar en `notes` dentro de la fila, usando el identificador de la anfitriona como clave. Se muestran al abrir el detalle de la celda.
- Verde significa «Cabe», amarillo «Cabe con condiciones», rojo «No cabe» y morado claro «Faltan pruebas». Los campos vacíos con relleno conservan el estado de su color. Si `✔` o `X` contradicen un relleno verde o rojo, la celda aparece como «Por revisar».
- Cargo y Hangar corresponden a `C` y `H`. Los demás códigos se muestran tal como se escribieron. El detalle conserva el color original y el enlace, cuando existen.
- Se conservaron las dos entradas de «Otros» y las cinco anfitrionas bajo `UNRELEASED`. Estas últimas requieren activar su filtro.
- Los fabricantes omitidos en las filas terrestres se tomaron de la última fila del grupo que indica fabricante. El encabezado vacío de `AP3` se interpretó como la zona `H` de `Starlancer TAC/MAX` por su proximidad a `AQ3–AQ4`. Esta entrada lleva `headerInferred` para poder corregirla si procede.

## Repositorio público

El sitio está preparado para alojarse como archivos estáticos. Si lo publicas en una página de proyecto de GitHub Pages con dominio `github.io`, el enlace al repositorio se deduce de la URL. Puedes fijar la URL pública en `config.js` si usas otro dominio o quieres indicar el repositorio de forma explícita.

Proyecto de referencia de la comunidad de Star Citizen.

[Licencia MIT](LICENSE).
