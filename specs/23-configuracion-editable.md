# SPEC 23 · Configuración editable

> Estado: **implementada en mock** (24-nov-2026) · Depende de: 06, 19 · Guía: `specs/00-guia-specs.md` · Cerebro: §11, §12

## 1 · Objetivo

En `/configuracion`, el administrador agrega y quita franjas horarias, zonas de delivery, puntos de recojo y métodos de pago. El bloque «Datos de demostración» desaparece.

## 2 · Alcance

**Entra:**

- Franjas horarias: agregar (inicio y fin), quitar, activar / desactivar.
- Zonas de delivery: agregar (nombre y costo), quitar, editar costo, activar / desactivar.
- Puntos de recojo: agregar, quitar y editar nombre, dirección y estado (Activo / Próximamente). Nuevo endpoint de guardado.
- Métodos de pago: agregar (nombre y nota), quitar, activar / desactivar. Deja de ser una lista cerrada.
- Quitar «Datos de demostración»: bloque, caso de uso, puerto, adaptador y handler `demo` del servidor mock. Reemplaza la herramienta «Reiniciar datos» de la SPEC 19.

**No entra:**

- Editar el horario de una franja o el nombre de una zona o método ya guardados (se quita y se agrega de nuevo).
- Datos de la cuenta de cada método de pago (número de Yape/Plin, cuenta bancaria).
- Que los pedidos usen métodos de pago nuevos (ver §13).
- Ordenar a mano las filas.

## 3 · Roles

Solo `administrador`, igual que la SPEC 06.

## 4 · Contrato (`src/api/configuracion.contrato.ts`)

- `MetodoPagoDto.id` pasa de `"yape" | "plin" | "transferencia"` a un id libre (`esquemaId`). `METODOS_PAGO` sigue existiendo solo para el método de pago de un pedido.
- En los cuerpos de guardado, cada elemento lleva `id` **opcional**: sin `id` es nuevo y el servidor le asigna uno. Un elemento guardado que no se envía se borra.
- Nuevo `PUT /admin/configuracion/puntos-recojo` con `{ puntosRecojo: { id?, nombre, direccion, estado }[] }` (`esquemaGuardarPuntosRecojoDto`).
- Límites: 12 franjas, 20 zonas, 10 puntos de recojo (`MAXIMO_PUNTOS_RECOJO`), 10 métodos de pago (`MAXIMO_METODOS_PAGO`).
- Nuevas reglas: sin franjas con el mismo horario; sin nombres repetidos (sin distinguir mayúsculas) en zonas, puntos y métodos; al menos 1 zona y 1 punto de recojo.

## 5 · Servidor mock

- `handlers/configuracion.ts`: `conId()` asigna `franja-xxxxxxxx`, `zona-…`, `recojo-…`, `metodo-…` con `generarId`; las franjas se guardan ordenadas por `inicio`; nuevo `guardarPuntosRecojo`.
- Se borran `handlers/demo.ts` y `servidorMock.demo`. `reiniciarServidorMock()` sigue para las pruebas.

## 6 · Dominio

- `FranjaEditable`, `ZonaEditable`, `PuntoRecojoEditable`, `MetodoPagoEditable`: la entidad con `id` opcional.
- `esquemaPuntosRecojo` y mensajes por campo; los errores llegan con ruta `<fila>.<campo>` para marcar la fila.
- `horarioDeFranjaNueva(franjas)`: la franja nueva empieza donde termina la última y dura 30 min (12:00–12:30 si no hay; vacía si pasaría de medianoche).
- `RepositorioConfiguracion.guardarPuntosRecojo`. Se borra el puerto `ReiniciadorDatos`.

## 7 · Aplicación

Nuevo caso `guardarPuntosRecojo`. Se borra `reiniciarDatosDemo`.

## 8 · Infraestructura

Adaptador mock con `// TODO: PUT /admin/configuracion/puntos-recojo (BACKEND.md §4)`. Se borran `fabrica-reiniciador-datos.ts` y `mocks/reiniciador-datos-mock.ts`.

## 9 · Componentes

- `useFilasEditables`: filas con clave local para React; `numeroDeNueva` numera las filas nuevas para sus etiquetas accesibles.
- `BotonAgregar` (Plus) a la izquierda del pie de cada tarjeta y `BotonQuitar` (Trash2, 44 × 44 px) en cada fila. «Quitar» se desactiva con una sola fila; «Agregar» al llegar al máximo.
- Filas nuevas: franja con dos campos de hora; zona con campo de nombre; método con nombre y nota. Las filas guardadas se muestran como texto.
- Puntos de recojo: todas las filas son editables (nombre, dirección, estado). En celular, campos uno debajo del otro con «Quitar» arriba a la derecha.
- Nada se guarda hasta pulsar «Guardar cambios» del bloque.

## 10 · Pruebas

Dominio (esquemas y `horarioDeFranjaNueva`), casos de uso con fake, adaptador mock (ids asignados), handler (401/403/422, ids, orden, nombres repetidos) y pantalla (agregar/quitar en los cuatro bloques, error en fila nueva, sin bloque de demo, 4 tamaños).

## 11 · Criterios de aceptación

- Agregar la franja 2:30–3:00, quitar 2:00–2:30 y guardar: al recargar se ve la lista nueva ordenada.
- Agregar la zona «Lambayeque» con S/ 9.00 y guardar: aparece al recargar.
- Editar la dirección del local y agregar un punto «Próximamente»: se conserva al recargar.
- Agregar «Tunki» y quitar «Plin»: se conserva al recargar.
- La pantalla no muestra «Datos de demostración» ni «Reiniciar datos».

## 12 · Backend

`BACKEND.md` §4 actualizado: ids opcionales, borrado por omisión, nuevo endpoint de puntos de recojo, métodos de pago libres y nuevas reglas.

## 13 · Supuestos y pendientes

- El método de pago de un pedido (`PedidoAdminDto.pago.metodo`) sigue siendo `yape | plin | transferencia`. Para que la app del cliente use un método nuevo, el pedido debe guardar el `id` y el nombre del método (SPEC 20, con el backend).
- Quitar una zona, franja o punto con pedidos de hoy no se bloquea en el mock. El backend debe decidir si lo impide o conserva el dato en el pedido (recomendado: el pedido guarda una copia del nombre).
- Sin «Reiniciar datos», para volver a la semilla del mock se borra la clave `ambrosia-admin:servidor-mock:v1` del navegador.
