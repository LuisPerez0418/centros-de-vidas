-- CreateEnum
CREATE TYPE "EstadoSuscripcion" AS ENUM ('ACTIVA', 'SUSPENDIDA', 'PRUEBA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('SUPER_ADMIN', 'ADMIN_CENTRO', 'PROFESIONAL', 'AUXILIAR');

-- CreateEnum
CREATE TYPE "TipoDocumento" AS ENUM ('CC', 'CE', 'PA', 'PEP', 'PPT');

-- CreateEnum
CREATE TYPE "EstadoAdultoMayor" AS ENUM ('ACTIVO', 'INACTIVO', 'RETIRADO', 'FALLECIDO');

-- CreateEnum
CREATE TYPE "EstadoPeriodo" AS ENUM ('ABIERTO', 'CERRADO');

-- CreateEnum
CREATE TYPE "EstadoValoracion" AS ENUM ('BORRADOR', 'FINALIZADA');

-- CreateTable
CREATE TABLE "centros_vida" (
    "id" UUID NOT NULL,
    "nombre" VARCHAR(150) NOT NULL,
    "nit" VARCHAR(30) NOT NULL,
    "municipio" VARCHAR(100),
    "departamento" VARCHAR(100),
    "direccion" VARCHAR(200),
    "telefono" VARCHAR(30),
    "email_contacto" VARCHAR(150),
    "estado_suscripcion" "EstadoSuscripcion" NOT NULL DEFAULT 'ACTIVA',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "centros_vida_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL,
    "centro_vida_id" UUID NOT NULL,
    "nombre_completo" VARCHAR(150) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "documento" VARCHAR(30) NOT NULL,
    "tarjeta_profesional" VARCHAR(50),
    "rol" "RolUsuario" NOT NULL DEFAULT 'PROFESIONAL',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "ultimo_acceso" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adultos_mayores" (
    "id" UUID NOT NULL,
    "centro_vida_id" UUID NOT NULL,
    "tipo_documento" "TipoDocumento" NOT NULL DEFAULT 'CC',
    "numero_documento" VARCHAR(30) NOT NULL,
    "nombres" VARCHAR(100) NOT NULL,
    "apellidos" VARCHAR(100) NOT NULL,
    "fecha_nacimiento" DATE NOT NULL,
    "sexo" VARCHAR(20),
    "eps" VARCHAR(100),
    "grupo_sanguineo" VARCHAR(10),
    "direccion" VARCHAR(200),
    "telefono_contacto" VARCHAR(30),
    "acudiente_nombre" VARCHAR(150),
    "acudiente_telefono" VARCHAR(30),
    "acudiente_parentesco" VARCHAR(50),
    "estado" "EstadoAdultoMayor" NOT NULL DEFAULT 'ACTIVO',
    "fecha_ingreso" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "observaciones_generales" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "adultos_mayores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "areas_atencion" (
    "id" UUID NOT NULL,
    "centro_vida_id" UUID NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "codigo" VARCHAR(30),
    "descripcion" TEXT,
    "obligatoria_por_defecto" BOOLEAN NOT NULL DEFAULT true,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "areas_atencion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "periodos_mensuales" (
    "id" UUID NOT NULL,
    "centro_vida_id" UUID NOT NULL,
    "anio_mes" VARCHAR(7) NOT NULL,
    "nombre" VARCHAR(100),
    "estado" "EstadoPeriodo" NOT NULL DEFAULT 'ABIERTO',
    "fecha_apertura" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_cierre" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "periodos_mensuales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "planes_atencion" (
    "id" UUID NOT NULL,
    "centro_vida_id" UUID NOT NULL,
    "adulto_mayor_id" UUID NOT NULL,
    "area_atencion_id" UUID NOT NULL,
    "periodo_mensual_id" UUID NOT NULL,
    "es_obligatoria" BOOLEAN NOT NULL DEFAULT true,
    "completada" BOOLEAN NOT NULL DEFAULT false,
    "observacion" VARCHAR(255),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "planes_atencion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "valoraciones" (
    "id" UUID NOT NULL,
    "centro_vida_id" UUID NOT NULL,
    "adulto_mayor_id" UUID NOT NULL,
    "profesional_id" UUID NOT NULL,
    "area_atencion_id" UUID NOT NULL,
    "periodo_mensual_id" UUID NOT NULL,
    "plan_atencion_id" UUID,
    "datos_clinicos" JSONB NOT NULL,
    "diagnostico" TEXT,
    "recomendaciones" TEXT,
    "estado" "EstadoValoracion" NOT NULL DEFAULT 'BORRADOR',
    "fecha_atencion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_finalizacion" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "valoraciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "centro_vida_id" UUID NOT NULL,
    "usuario_id" UUID,
    "accion" VARCHAR(100) NOT NULL,
    "entidad_afectada" VARCHAR(80) NOT NULL,
    "entidad_id" VARCHAR(64) NOT NULL,
    "datos_anteriores" JSONB,
    "datos_nuevos" JSONB,
    "ip_origen" VARCHAR(45),
    "user_agent" VARCHAR(255),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_UsuarioAreas" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "centros_vida_nit_key" ON "centros_vida"("nit");

-- CreateIndex
CREATE INDEX "usuarios_centro_vida_id_rol_idx" ON "usuarios"("centro_vida_id", "rol");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_centro_vida_id_email_key" ON "usuarios"("centro_vida_id", "email");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_centro_vida_id_documento_key" ON "usuarios"("centro_vida_id", "documento");

-- CreateIndex
CREATE INDEX "adultos_mayores_centro_vida_id_estado_idx" ON "adultos_mayores"("centro_vida_id", "estado");

-- CreateIndex
CREATE INDEX "adultos_mayores_centro_vida_id_apellidos_nombres_idx" ON "adultos_mayores"("centro_vida_id", "apellidos", "nombres");

-- CreateIndex
CREATE UNIQUE INDEX "adultos_mayores_centro_vida_id_tipo_documento_numero_docume_key" ON "adultos_mayores"("centro_vida_id", "tipo_documento", "numero_documento");

-- CreateIndex
CREATE INDEX "areas_atencion_centro_vida_id_activa_idx" ON "areas_atencion"("centro_vida_id", "activa");

-- CreateIndex
CREATE UNIQUE INDEX "areas_atencion_centro_vida_id_nombre_key" ON "areas_atencion"("centro_vida_id", "nombre");

-- CreateIndex
CREATE INDEX "periodos_mensuales_centro_vida_id_estado_idx" ON "periodos_mensuales"("centro_vida_id", "estado");

-- CreateIndex
CREATE UNIQUE INDEX "periodos_mensuales_centro_vida_id_anio_mes_key" ON "periodos_mensuales"("centro_vida_id", "anio_mes");

-- CreateIndex
CREATE INDEX "planes_atencion_centro_vida_id_periodo_mensual_id_completad_idx" ON "planes_atencion"("centro_vida_id", "periodo_mensual_id", "completada");

-- CreateIndex
CREATE INDEX "planes_atencion_centro_vida_id_adulto_mayor_id_periodo_mens_idx" ON "planes_atencion"("centro_vida_id", "adulto_mayor_id", "periodo_mensual_id");

-- CreateIndex
CREATE UNIQUE INDEX "planes_atencion_centro_vida_id_adulto_mayor_id_area_atencio_key" ON "planes_atencion"("centro_vida_id", "adulto_mayor_id", "area_atencion_id", "periodo_mensual_id");

-- CreateIndex
CREATE UNIQUE INDEX "valoraciones_plan_atencion_id_key" ON "valoraciones"("plan_atencion_id");

-- CreateIndex
CREATE INDEX "valoraciones_centro_vida_id_periodo_mensual_id_estado_idx" ON "valoraciones"("centro_vida_id", "periodo_mensual_id", "estado");

-- CreateIndex
CREATE INDEX "valoraciones_centro_vida_id_profesional_id_periodo_mensual__idx" ON "valoraciones"("centro_vida_id", "profesional_id", "periodo_mensual_id");

-- CreateIndex
CREATE INDEX "valoraciones_centro_vida_id_adulto_mayor_id_idx" ON "valoraciones"("centro_vida_id", "adulto_mayor_id");

-- CreateIndex
CREATE UNIQUE INDEX "valoraciones_centro_vida_id_adulto_mayor_id_area_atencion_i_key" ON "valoraciones"("centro_vida_id", "adulto_mayor_id", "area_atencion_id", "periodo_mensual_id");

-- CreateIndex
CREATE INDEX "audit_logs_centro_vida_id_created_at_idx" ON "audit_logs"("centro_vida_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "audit_logs_centro_vida_id_entidad_afectada_entidad_id_idx" ON "audit_logs"("centro_vida_id", "entidad_afectada", "entidad_id");

-- CreateIndex
CREATE INDEX "audit_logs_centro_vida_id_usuario_id_idx" ON "audit_logs"("centro_vida_id", "usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "_UsuarioAreas_AB_unique" ON "_UsuarioAreas"("A", "B");

-- CreateIndex
CREATE INDEX "_UsuarioAreas_B_index" ON "_UsuarioAreas"("B");

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_centro_vida_id_fkey" FOREIGN KEY ("centro_vida_id") REFERENCES "centros_vida"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adultos_mayores" ADD CONSTRAINT "adultos_mayores_centro_vida_id_fkey" FOREIGN KEY ("centro_vida_id") REFERENCES "centros_vida"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "areas_atencion" ADD CONSTRAINT "areas_atencion_centro_vida_id_fkey" FOREIGN KEY ("centro_vida_id") REFERENCES "centros_vida"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "periodos_mensuales" ADD CONSTRAINT "periodos_mensuales_centro_vida_id_fkey" FOREIGN KEY ("centro_vida_id") REFERENCES "centros_vida"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planes_atencion" ADD CONSTRAINT "planes_atencion_centro_vida_id_fkey" FOREIGN KEY ("centro_vida_id") REFERENCES "centros_vida"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planes_atencion" ADD CONSTRAINT "planes_atencion_adulto_mayor_id_fkey" FOREIGN KEY ("adulto_mayor_id") REFERENCES "adultos_mayores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planes_atencion" ADD CONSTRAINT "planes_atencion_area_atencion_id_fkey" FOREIGN KEY ("area_atencion_id") REFERENCES "areas_atencion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planes_atencion" ADD CONSTRAINT "planes_atencion_periodo_mensual_id_fkey" FOREIGN KEY ("periodo_mensual_id") REFERENCES "periodos_mensuales"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "valoraciones" ADD CONSTRAINT "valoraciones_centro_vida_id_fkey" FOREIGN KEY ("centro_vida_id") REFERENCES "centros_vida"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "valoraciones" ADD CONSTRAINT "valoraciones_adulto_mayor_id_fkey" FOREIGN KEY ("adulto_mayor_id") REFERENCES "adultos_mayores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "valoraciones" ADD CONSTRAINT "valoraciones_profesional_id_fkey" FOREIGN KEY ("profesional_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "valoraciones" ADD CONSTRAINT "valoraciones_area_atencion_id_fkey" FOREIGN KEY ("area_atencion_id") REFERENCES "areas_atencion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "valoraciones" ADD CONSTRAINT "valoraciones_periodo_mensual_id_fkey" FOREIGN KEY ("periodo_mensual_id") REFERENCES "periodos_mensuales"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "valoraciones" ADD CONSTRAINT "valoraciones_plan_atencion_id_fkey" FOREIGN KEY ("plan_atencion_id") REFERENCES "planes_atencion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_centro_vida_id_fkey" FOREIGN KEY ("centro_vida_id") REFERENCES "centros_vida"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_UsuarioAreas" ADD CONSTRAINT "_UsuarioAreas_A_fkey" FOREIGN KEY ("A") REFERENCES "areas_atencion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_UsuarioAreas" ADD CONSTRAINT "_UsuarioAreas_B_fkey" FOREIGN KEY ("B") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
