# Requisitos de backend de la web de usuario (ambrosia-frontend)

> Sacado de `ambrosia-frontend/CEREBRO.md` §8 y de las specs ya implementadas, que se retiraron del repositorio. Se lee junto con `16-backend-real.md` y `contrato-api.md`.

## 1 · Fase backend (preparado, no implementado)

- Google Sign-In → el **backend** verifica el ID token de Google y emite una cookie de sesión `HttpOnly; Secure; SameSite=Lax`. **Ningún token en `localStorage`**.
- `src/proxy.ts` (Next) redirige según la presencia de la cookie; el servidor valida de verdad.
- `shared/infraestructura/http/http-client.ts`: `credentials: "include"`, cabecera anti-CSRF en mutaciones, tiempo límite, errores tipados (`ErrorRed`, `ErrorNoAutorizado` → cierra sesión, `ErrorValidacion`), y **toda respuesta pasa por Zod** en el mapeador.
- El backend revalida alergias, horario límite, precio y total.

## 2 · Menú por gramos y notificaciones (SPEC 19)

### 2.1 Cálculo de la porción (servidor)

Hoy lo hace `mock-server/calculos/porcion.ts`, una función pura. Las metas son las del almuerzo de hoy en el Control diario: `reparto[almuerzo]`, con kcal, proteína, carbohidratos y grasa.

| Parte          | Gramos                                                                                                                       |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Plato (`menu`) | proteína del almuerzo ÷ proteína por 100 g × 100 · entre 80 y 600 g                                                          |
| Ensalada       | fija, `configuracion.porcionEnsaladaG` (150 g) · 0 sin ensalada                                                              |
| Bebida         | fija, `configuracion.porcionBebidaMl` (300 ml) · 0 sin bebida                                                                |
| Carbohidrato   | (carbohidratos del almuerzo − los que ya aportan plato, ensalada y bebida) ÷ carbohidratos por 100 g × 100 · entre 0 y 500 g |

- Los gramos se redondean a 5 g. kcal y macros son la suma real de las partes.
- **Precio de cada parte** = cantidad ÷ 100 × `precioPor100Centimos`, redondeado a 10 céntimos. Subtotal = suma de las partes. El total suma el delivery.
- Caso de referencia (Carlos, almuerzo 967 kcal): seco de pollo 305 g, arroz 255 g, chicha morada 300 ml y ensalada fresca 150 g. Da **947 kcal** y **S/ 23.50**; con delivery, S/ 28.50.

### 2.2 Pendiente

- `GET /menu/del-dia` con el catálogo completo, tipos y valores por 100 g.
- `POST /menu/platos/{id}/porcion` con la regla del §2.1, que debe revalidar `POST /pedidos`.
- `PedidoDto` con alergias, nota, componentes y estado de pago.
- `/me/notificaciones` y la creación de notificaciones en cada cambio de estado del pedido y del pago.
- Confirmar con el dueño las porciones fijas de ensalada y bebida, y los límites de gramos.

## 3 · Estados del pedido

El backend real cambia los estados desde la cocina (web de administración). No expone ningún endpoint para que el cliente avance el estado de su pedido.
