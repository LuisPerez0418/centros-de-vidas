# 🏥 Sistema de Gestión para Centros de Vida (Colombia) - SaaS Multi-tenant

Plataforma backend robusta bajo arquitectura de **Monolito Modular** y modelo **Multi-tenant por diseño**, orientada a la gestión integral, seguimiento clínico mensual y cumplimiento normativo de los Centros de Vida en Colombia.

---

## 🚀 1. Stack Tecnológico

- **Entorno de Ejecución:** Node.js (v18+)
- **Lenguaje:** TypeScript (Strict mode habilitado)
- **Framework Web:** Express.js
- **Base de Datos:** PostgreSQL
- **ORM:** Prisma ORM (v5.22+)
- **Seguridad & Auth:** JSON Web Tokens (JWT) + Bcrypt (12 salt rounds)
- **Frontend (Planificado):** React, Vite, Tailwind CSS

---

## 🏛️ 2. Arquitectura y Principios de Diseño

### 2.1 Multi-tenant por Diseño (Aislamiento Estricto)
- Cada consulta, inserción, actualización y borrado lógico está obligatoriamente restringido por `centro_vida_id`.
- El `centro_vida_id` se extrae criptográficamente del token JWT verificado en `auth.middleware.ts`; **nunca se confía del cuerpo (`req.body`) ni de parámetros no verificados**.
- En la base de datos, todas las tablas operativas utilizan índices compuestos y restricciones `@@unique([centro_vida_id, ...])` para garantizar rendimiento y evitar colisiones entre instituciones.

### 2.2 Monolito Modular
El sistema se organiza en dominios de negocio desacoplados en `src/modules/`, cada uno encapsulando sus propios controladores, servicios y rutas:
- **`auth`**: Autenticación, JWT, perfil (`/me`) y cambio de contraseña.
- **`centros-vida`**: Configuración institucional y onboarding de tenants.
- **`usuarios`**: Gestión de administradores y profesionales, asignación de especialidades y Soft Delete.
- **`adultos-mayores`**: Registro demográfico y control de beneficiarios.
- **`areas-atencion`**: Catálogo de especialidades configurables por centro.
- **`seguimiento`**: Apertura/cierre de ciclos mensuales (`YYYY-MM`), planes de atención obligatorios y dashboard de métricas.
- **`valoraciones`**: Registro clínico en JSONB, control de borradores, inmutabilidad de historias finalizadas y validación por especialidad del profesional.
- **`audit-logs`**: Historial inmutable de eventos críticos (*append-only*).

### 2.3 Seguridad Clínica y Defensiva
- **Ocultamiento de datos sensibles**: `password_hash` nunca se expone en ninguna respuesta JSON.
- **Integridad referencial y Soft Delete**: `onDelete: Restrict` evita borrados accidentales en cascada. Los usuarios y áreas se inactivan (`activo: false`).
- **Inmutabilidad de Valoraciones**: Una valoración en estado `FINALIZADA` no puede modificarse bajo ninguna circunstancia (retorna HTTP 400).
- **Validación de Especialidad**: Un profesional solo puede registrar o finalizar valoraciones de las áreas que tiene asignadas (ej. un psicólogo no puede valorar medicina).
- **Validación UUID**: Middleware defensivo `validarUuidParam` que intercepta IDs inválidos con HTTP 400 antes de llegar a PostgreSQL.

---

## 🗄️ 3. Modelo de Datos (Prisma Relational Schema)

```mermaid
erDiagram
    CentroVida ||--o{ Usuario : "tiene"
    CentroVida ||--o{ AdultoMayor : "atiende"
    CentroVida ||--o{ AreaAtencion : "configura"
    CentroVida ||--o{ PeriodoMensual : "opera"
    CentroVida ||--o{ PlanAtencion : "planifica"
    CentroVida ||--o{ Valoracion : "registra"
    CentroVida ||--o{ AuditLog : "audita"

    Usuario }|--|{ AreaAtencion : "UsuarioAreas (asignadas)"
    Usuario ||--o{ Valoracion : "diligencia"
    AdultoMayor ||--o{ PlanAtencion : "recibe"
    AdultoMayor ||--o{ Valoracion : "es_valorado"
    AreaAtencion ||--o{ PlanAtencion : "aplica"
    AreaAtencion ||--o{ Valoracion : "especialidad"
    PeriodoMensual ||--o{ PlanAtencion : "mes"
    PeriodoMensual ||--o{ Valoracion : "ciclo"
    PlanAtencion |o--o| Valoracion : "cumple"
```

---

## 📁 4. Estructura del Proyecto

```text
.
├── prisma/
│   ├── schema.prisma              # Esquema de base de datos relacional
│   ├── seed.ts                    # Semilla con datos base (Tenant, Admin, Áreas)
│   └── migrations/                # Historial de migraciones SQL
├── src/
│   ├── config/
│   │   └── prisma.ts              # Cliente Prisma Singleton
│   ├── middlewares/
│   │   ├── auth.middleware.ts     # Extracción y validación de JWT Multi-tenant
│   │   ├── role.middleware.ts     # Control de acceso basado en roles (RBAC)
│   │   └── uuid.middleware.ts     # Validación defensiva de formato UUID
│   ├── utils/
│   │   ├── auth.utils.ts          # Hasheo con bcrypt (12 salt) y firma de JWT
│   │   └── validators.utils.ts    # Validadores de formato (UUID regex)
│   ├── modules/
│   │   ├── auth/                  # /api/v1/auth
│   │   ├── centros-vida/          # /api/v1/centros-vida
│   │   ├── usuarios/              # /api/v1/usuarios
│   │   ├── adultos-mayores/       # /api/v1/adultos-mayores
│   │   ├── areas-atencion/        # /api/v1/areas-atencion
│   │   ├── seguimiento/           # /api/v1/seguimiento y /api/v1/dashboard
│   │   ├── valoraciones/          # /api/v1/valoraciones
│   │   └── audit-logs/            # /api/v1/audit-logs
│   ├── app.ts                     # Configuración de Express, CORS y enrutador modular
│   └── server.ts                  # Arranque del servidor y conexión a PostgreSQL
├── .env.example                   # Plantilla de variables de entorno
├── .gitignore                     # Exclusiones de Git
├── package.json                   # Scripts y dependencias
└── tsconfig.json                  # Configuración de TypeScript
```

---

## 📡 5. Catálogo de Endpoints API (`/api/v1`)

### 5.1 Autenticación (`/api/v1/auth`)
| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `POST` | `/api/v1/auth/login` | Público | Inicio de sesión con documento y contraseña. Retorna JWT. |
| `GET` | `/api/v1/auth/me` | Autenticado | Devuelve perfil completo, centro de vida y áreas asignadas. |
| `PATCH`| `/api/v1/auth/cambiar-password` | Autenticado | Permite al titular cambiar su clave con verificación previa. |

### 5.2 Centros de Vida / Tenants (`/api/v1/centros-vida`)
| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/v1/centros-vida/mi-centro` | Autenticado | Datos del Centro de Vida actual y métricas de conteo. |
| `PATCH`| `/api/v1/centros-vida/mi-centro` | `ADMIN_CENTRO`, `SUPER_ADMIN` | Actualiza datos de contacto institucionales. |
| `POST` | `/api/v1/centros-vida/onboarding` | `SUPER_ADMIN` | Registra un nuevo Centro con sus 4 áreas y admin inicial. |

### 5.3 Usuarios y Profesionales (`/api/v1/usuarios`)
| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/v1/usuarios` | `ADMIN_CENTRO`, `SUPER_ADMIN` | Lista usuarios del centro (soporta `?solo_activos=true`). |
| `GET` | `/api/v1/usuarios/:id` | `ADMIN_CENTRO`, `SUPER_ADMIN` | Detalle de un usuario/profesional por UUID. |
| `POST` | `/api/v1/usuarios` | `ADMIN_CENTRO`, `SUPER_ADMIN` | Crea profesional, asigna áreas y hashea clave temporal. |
| `PATCH`| `/api/v1/usuarios/:id` | `ADMIN_CENTRO`, `SUPER_ADMIN` | Actualiza datos y áreas (con validación de colisión 409). |
| `PATCH`| `/api/v1/usuarios/:id/suspender` | `ADMIN_CENTRO`, `SUPER_ADMIN` | Inactiva o reactiva a un usuario (*Soft Delete*). |

### 5.4 Catálogo de Áreas de Atención (`/api/v1/areas-atencion`)
| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/v1/areas-atencion` | Autenticado | Lista áreas de atención del centro (`?incluir_inactivas=true`). |
| `GET` | `/api/v1/areas-atencion/:id` | Autenticado | Detalle de un área y sus profesionales activos. |
| `POST` | `/api/v1/areas-atencion` | `ADMIN_CENTRO`, `SUPER_ADMIN` | Registra nueva área (validación de nombre único por centro). |
| `PATCH`| `/api/v1/areas-atencion/:id` | `ADMIN_CENTRO`, `SUPER_ADMIN` | Modifica o activa/desactiva un área. |

### 5.5 Adultos Mayores (`/api/v1/adultos-mayores`)
| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/v1/adultos-mayores` | Autenticado | Lista adultos mayores activos (`?incluir_inactivos=true`). |
| `GET` | `/api/v1/adultos-mayores/:id` | Autenticado | Detalle demográfico y clínico del adulto mayor. |
| `POST` | `/api/v1/adultos-mayores` | Autenticado | Registra nuevo beneficiario (previene duplicidad de cédula). |
| `PATCH`| `/api/v1/adultos-mayores/:id` | Autenticado | Actualiza datos demográficos o estado de permanencia. |

### 5.6 Seguimiento Mensual y Dashboard (`/api/v1/seguimiento`)
| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `POST` | `/api/v1/seguimiento/periodos` | `ADMIN_CENTRO`, `SUPER_ADMIN` | Abre un ciclo mensual (`"YYYY-MM"`). |
| `GET` | `/api/v1/seguimiento/periodos` | Autenticado | Lista los períodos del Centro de Vida. |
| `PATCH`| `/api/v1/seguimiento/periodos/:id/cerrar` | `ADMIN_CENTRO`, `SUPER_ADMIN` | Cierra el ciclo mensual impidiendo modificaciones clínicas. |
| `POST` | `/api/v1/seguimiento/planes` | `ADMIN_CENTRO`, `SUPER_ADMIN` | Asigna áreas obligatorias en estado `PENDIENTE`. |
| `GET` | `/api/v1/seguimiento/progreso/:adultoId/:periodoId` | Autenticado | Métricas de avance (% de cumplimiento) de un adulto. |
| `GET` | `/api/v1/dashboard/resumen-mes/:periodoId` | Autenticado | Métricas globales del mes y ranking de áreas con pendientes. |

### 5.7 Valoraciones Clínicas (`/api/v1/valoraciones`)
| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/v1/valoraciones/adulto/:adultoId/periodo/:periodoId` | `PROFESIONAL`, `ADMIN_CENTRO` | Consulta valoraciones de un adulto en un período. |
| `GET` | `/api/v1/valoraciones/:id` | `PROFESIONAL`, `ADMIN_CENTRO` | Consulta valoración clínica individual por UUID. |
| `POST` | `/api/v1/valoraciones/borrador` | `PROFESIONAL` (de su área), `ADMIN_CENTRO` | Guarda o actualiza valoración en estado `BORRADOR` (JSONB). |
| `PATCH`| `/api/v1/valoraciones/:id/finalizar` | `PROFESIONAL` (de su área), `ADMIN_CENTRO` | Cierra la valoración a `FINALIZADA` (Inmutable, sync plan y audit log). |

### 5.8 Auditoría (`/api/v1/audit-logs`)
| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/v1/audit-logs` | `ADMIN_CENTRO`, `SUPER_ADMIN` | Historial inmutable ordenado cronológicamente por tenant. |

---

## ⚙️ 6. Instalación y Puesta en Marcha

### Prerrequisitos
- Node.js >= 18
- PostgreSQL corriendo localmente o en la nube

### Pasos de Configuración

1. **Clonar e instalar dependencias:**
   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd "Centro de Vida"
   npm install
   ```

2. **Configurar variables de entorno:**
   ```bash
   cp .env.example .env
   ```
   Editar `.env` con las credenciales de PostgreSQL:
   ```env
   PORT=4000
   NODE_ENV=development
   DATABASE_URL="postgresql://usuario:password@localhost:5432/centro_vida_db?schema=public"
   JWT_SECRET="tu_clave_secreta_super_segura_de_minimo_32_caracteres"
   JWT_EXPIRES_IN="8h"
   CORS_ORIGIN="http://localhost:5173"
   ```

3. **Compilar cliente Prisma y ejecutar migraciones:**
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```

4. **Poblar datos iniciales (Seed):**
   ```bash
   npm run prisma:seed
   ```
   *Crea automáticamente el Centro de Vida base, 4 áreas (Medicina, Psicología, Nutrición, Trabajo Social) y el usuario Administrador:*
   - **Documento:** `1000000001`
   - **Contraseña:** `Admin123*`

5. **Iniciar en entorno de desarrollo:**
   ```bash
   npm run dev
   ```
   El servidor estará disponible en `http://localhost:4000` y el health check en `http://localhost:4000/api/health`.

6. **Explorador Visual de Datos (Prisma Studio):**
   ```bash
   npm run prisma:studio
   ```

---

## 🧪 7. Pruebas y Verificación

El proyecto cuenta con verificación estricta de compilación y pruebas de integración End-to-End:
- **Verificación de Tipos TypeScript:**
  ```bash
  npm run build
  ```
- **Validación del Esquema:**
  ```bash
  npx prisma validate
  ```
