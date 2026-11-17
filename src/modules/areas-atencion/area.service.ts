import prisma from '../../config/prisma';

// ============================================================================
// SERVICIO DE ÁREAS DE ATENCIÓN (CATÁLOGO CONFIGURABLE POR CENTRO DE VIDA)
// ============================================================================

export interface CrearAreaAtencionDTO {
  nombre: string;
  codigo?: string;
  descripcion?: string;
  obligatoria_por_defecto?: boolean;
}

export interface ActualizarAreaAtencionDTO extends Partial<CrearAreaAtencionDTO> {
  activa?: boolean;
}

export class AreaAtencionError extends Error {
  public statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'AreaAtencionError';
    this.statusCode = statusCode;
  }
}

export class AreaService {
  /**
   * Crea una nueva Área de Atención (ej. Gerontología, Fisioterapia) en el Centro de Vida.
   * Verifica que no exista otra área con el mismo nombre dentro del mismo `centro_vida_id`.
   */
  async create(centroVidaId: string, data: CrearAreaAtencionDTO) {
    const nombreLimpio = data.nombre.trim();

    // 1. Verificar duplicidad de nombre dentro del mismo Centro de Vida (case-insensitive)
    const existente = await prisma.areaAtencion.findFirst({
      where: {
        centro_vida_id: centroVidaId,
        nombre: {
          equals: nombreLimpio,
          mode: 'insensitive',
        },
      },
      select: { id: true, nombre: true },
    });

    if (existente) {
      throw new AreaAtencionError(
        `Ya existe un área de atención llamada "${existente.nombre}" en este Centro de Vida.`,
        409
      );
    }

    // 2. Crear área inyectando obligatoriamente `centro_vida_id`
    return prisma.areaAtencion.create({
      data: {
        centro_vida_id: centroVidaId,
        nombre: nombreLimpio,
        codigo: data.codigo?.trim(),
        descripcion: data.descripcion?.trim(),
        obligatoria_por_defecto:
          typeof data.obligatoria_por_defecto === 'boolean'
            ? data.obligatoria_por_defecto
            : true,
        activa: true,
      },
    });
  }

  /**
   * Lista todas las Áreas de Atención del Centro de Vida.
   * Por defecto devuelve solo las activas, o todas si `incluirInactivas = true`.
   */
  async findAll(centroVidaId: string, incluirInactivas = false) {
    return prisma.areaAtencion.findMany({
      where: {
        centro_vida_id: centroVidaId,
        ...(incluirInactivas ? {} : { activa: true }),
      },
      orderBy: { nombre: 'asc' },
    });
  }

  /**
   * Obtiene el detalle de un Área de Atención verificando que pertenezca al `centro_vida_id`.
   */
  async findOne(centroVidaId: string, areaId: string) {
    const area = await prisma.areaAtencion.findFirst({
      where: {
        id: areaId,
        centro_vida_id: centroVidaId,
      },
      include: {
        profesionales: {
          where: { activo: true },
          select: {
            id: true,
            nombre_completo: true,
            email: true,
            tarjeta_profesional: true,
          },
        },
      },
    });

    if (!area) {
      throw new AreaAtencionError(
        'Área de atención no encontrada en este Centro de Vida.',
        404
      );
    }

    return area;
  }

  /**
   * Actualiza los datos o el estado (`activa` - Soft Delete) de un Área de Atención
   * garantizando aislamiento por `centro_vida_id`.
   */
  async update(centroVidaId: string, areaId: string, data: ActualizarAreaAtencionDTO) {
    const actual = await this.findOne(centroVidaId, areaId);

    // Si cambia el nombre, validar que no colisione con otra área del mismo centro
    if (data.nombre && data.nombre.trim().toLowerCase() !== actual.nombre.toLowerCase()) {
      const duplicada = await prisma.areaAtencion.findFirst({
        where: {
          centro_vida_id: centroVidaId,
          nombre: {
            equals: data.nombre.trim(),
            mode: 'insensitive',
          },
          id: { not: areaId },
        },
      });

      if (duplicada) {
        throw new AreaAtencionError(
          `Otra área de atención en este Centro de Vida ya tiene el nombre "${duplicada.nombre}".`,
          409
        );
      }
    }

    await prisma.areaAtencion.updateMany({
      where: {
        id: areaId,
        centro_vida_id: centroVidaId,
      },
      data: {
        ...(data.nombre && { nombre: data.nombre.trim() }),
        ...(data.codigo !== undefined && { codigo: data.codigo?.trim() }),
        ...(data.descripcion !== undefined && { descripcion: data.descripcion?.trim() }),
        ...(typeof data.obligatoria_por_defecto === 'boolean' && {
          obligatoria_por_defecto: data.obligatoria_por_defecto,
        }),
        ...(typeof data.activa === 'boolean' && { activa: data.activa }),
      },
    });

    return this.findOne(centroVidaId, areaId);
  }
}

export const areaService = new AreaService();
