import { PrismaClient, EstadoSuscripcion, RolUsuario } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();
const SALT_ROUNDS = 12;

// ============================================================================
// SCRIPT DE SEMILLA (SEED) MULTI-TENANT - ARRANQUE INICIAL DEL SISTEMA
// ============================================================================

async function main() {
  console.log('🌱 Iniciando proceso de Seed para el Sistema de Centros de Vida...');

  // 1. Limpieza segura respetando el orden de claves foráneas (onDelete: Restrict)
  // Se ejecuta dentro de una transacción de las tablas hijas hacia la entidad raíz (CentroVida)
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.valoracion.deleteMany(),
    prisma.planAtencion.deleteMany(),
    prisma.periodoMensual.deleteMany(),
    prisma.adultoMayor.deleteMany(),
    // Al borrar usuarios y áreas se limpia automáticamente la tabla pivote `_UsuarioAreas`
    prisma.usuario.deleteMany(),
    prisma.areaAtencion.deleteMany(),
    prisma.centroVida.deleteMany(),
  ]);

  console.log('🧹 Base de datos limpiada correctamente (orden de dependencias respetado).');

  // 2. Crear el Centro de Vida Principal (Tenant Inicial)
  const centroVida = await prisma.centroVida.create({
    data: {
      nombre: 'Centro de Vida Mis Años Dorados',
      nit: '900123456-1',
      municipio: 'Medellín',
      departamento: 'Antioquia',
      direccion: 'Calle 50 # 45-20',
      telefono: '6043210000',
      email_contacto: 'contacto@misanosdorados.org.co',
      estado_suscripcion: EstadoSuscripcion.ACTIVA,
      activo: true,
    },
  });

  console.log(`🏢 Centro de Vida creado: "${centroVida.nombre}" (ID: ${centroVida.id})`);

  // 3. Crear las 4 Áreas de Atención Base asociadas a este Centro de Vida
  const catalogoAreas = [
    {
      nombre: 'Medicina',
      codigo: 'MED-01',
      descripcion: 'Valoración médica general y control geriátrico mensual.',
      obligatoria_por_defecto: true,
    },
    {
      nombre: 'Psicología',
      codigo: 'PSI-01',
      descripcion: 'Valoración cognitiva, emocional y salud mental del adulto mayor.',
      obligatoria_por_defecto: true,
    },
    {
      nombre: 'Nutrición',
      codigo: 'NUT-01',
      descripcion: 'Control antropométrico, tamizaje nutricional (MNA) y plan alimentario.',
      obligatoria_por_defecto: true,
    },
    {
      nombre: 'Trabajo Social',
      codigo: 'TSO-01',
      descripcion: 'Valoración sociofamiliar, redes de apoyo y vulnerabilidad.',
      obligatoria_por_defecto: true,
    },
  ];

  const areasCreadas = await Promise.all(
    catalogoAreas.map((area) =>
      prisma.areaAtencion.create({
        data: {
          centro_vida_id: centroVida.id,
          nombre: area.nombre,
          codigo: area.codigo,
          descripcion: area.descripcion,
          obligatoria_por_defecto: area.obligatoria_por_defecto,
          activa: true,
        },
      })
    )
  );

  console.log(
    `🩺 ${areasCreadas.length} Áreas de Atención base creadas:`,
    areasCreadas.map((a) => `${a.nombre} (${a.id})`).join(', ')
  );

  // 4. Crear el Usuario Administrador del Centro con contraseña conocida ("Admin123*")
  const passwordTemporalPlana = 'Admin123*';
  const passwordHash = await bcrypt.hash(passwordTemporalPlana, SALT_ROUNDS);

  const adminUsuario = await prisma.usuario.create({
    data: {
      centro_vida_id: centroVida.id,
      nombre_completo: 'Coordinador General Centro de Vida',
      email: 'admin@misanosdorados.org.co',
      documento: '1000000001',
      password_hash: passwordHash,
      tarjeta_profesional: 'ADMIN-CV-001',
      rol: RolUsuario.ADMIN_CENTRO,
      activo: true,
      // Vinculamos las 4 áreas al administrador por si realiza pruebas operativas
      areas_asignadas: {
        connect: areasCreadas.map((area) => ({ id: area.id })),
      },
    },
  });

  console.log('👤 Usuario Administrador creado exitosamente:');
  console.log('   --------------------------------------------------');
  console.log(`   Centro de Vida ID : ${centroVida.id}`);
  console.log(`   Usuario ID        : ${adminUsuario.id}`);
  console.log(`   Rol               : ${adminUsuario.rol}`);
  console.log(`   Documento (Login) : ${adminUsuario.documento}`);
  console.log(`   Password (Login)  : ${passwordTemporalPlana}`);
  console.log('   --------------------------------------------------');
  console.log('✅ Seed finalizado con éxito.');
}

main()
  .catch((error) => {
    console.error('❌ Error ejecutando el Seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
