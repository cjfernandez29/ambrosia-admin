# ambrosia-admin

Web de administración de **Ambrosía**: pedidos, pagos y cocina en un solo lugar, para el equipo (administrador, cocinero y repartidor).

- Arquitectura, roles y reglas: [`CEREBRO.md`](CEREBRO.md)
- Reglas para el asistente de IA: [`CLAUDE.md`](CLAUDE.md)
- Entregas: [`specs/`](specs)
- Lo que debe ofrecer el backend: [`BACKEND.md`](BACKEND.md)

## Requisitos

- Node 24 (`.nvmrc`)
- pnpm 12.6.0 (nunca npm ni yarn)

## Empezar

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Se abre en `http://localhost:3001`. Mientras no exista el backend se usan **datos mock** (`NEXT_PUBLIC_USAR_MOCKS=true`).

## Variables de entorno

| Variable                      | Valores                                                  | Por defecto | Qué hace                                                              |
| ----------------------------- | -------------------------------------------------------- | ----------- | --------------------------------------------------------------------- |
| `NEXT_PUBLIC_USAR_MOCKS`      | `true` · `false`                                         | `true`      | Datos del servidor mock (`true`) o del backend real (`false`).        |
| `NEXT_PUBLIC_RETRASO_MOCK_MS` | `0` a `5000`                                             | `300`       | Retraso simulado de los adaptadores mock, en milisegundos.            |
| `NEXT_PUBLIC_ESCENARIO_MOCK`  | `demo`                                                   | `demo`      | Estado inicial del servidor mock.                                     |
| `NEXT_PUBLIC_URL_API`         | URL `https` (o `http://localhost` en desarrollo) o vacía | vacía       | URL base del backend. Obligatoria con `NEXT_PUBLIC_USAR_MOCKS=false`. |

## Usuarios de demostración (solo con mocks)

| Correo                       | Rol           |
| ---------------------------- | ------------- |
| `administrador@ambrosia.com` | Administrador |
| `cocinero@ambrosia.com`      | Cocinero      |
| `repartidor1@ambrosia.com`   | Repartidor    |
| `repartidor2@ambrosia.com`   | Repartidor    |
| `repartidor3@ambrosia.com`   | Repartidor    |

Contraseña de todos: `12345`. Viven en `src/mock-server/seed.ts` y no existen en el backend real.

## Comentarios en el código

El código no lleva comentarios. La única excepción es `// TODO: <qué falta>` donde se va a conectar una API del backend real.

## Comandos

```bash
pnpm dev             # desarrollo en :3001
pnpm build
pnpm lint
pnpm typecheck
pnpm test
pnpm test:cobertura
pnpm verificar       # typecheck + lint + test
```
