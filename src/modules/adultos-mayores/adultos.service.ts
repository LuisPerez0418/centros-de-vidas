import { EstadoAdultoMayor, TipoDocumento } from '@prisma/client';
import prisma from '../../config/prisma';

// ============================================================================
// SERVICIO DE ADULTOS MAYORES (AISLAMIENTO MULTI-TENANT ESTRICTO)
// ============================================================================

export interface CrearAdultoMayorDTO {
  tipo_documento?: TipoDocumento;
  numero_documento: string;
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string | Date;
  sexo?: string;
  eps?: string;
  grupo_sanguineo?: string;
  direccion?: string;
  telefono_contacto?: string;
  acudiente_nombre?: string;
  acudiente_telefono?: string;
  acudiente_parentesco?: string;
  fecha_ingreso?: string | Date;
  observaciones_generales?: string;
}

export interface ActualizarAdultoMayorDTO extends Partial<CrearAdultoMayorDTO> {
  estado?: EstadoAdultoMayor;
}

export class AdultoMayorError extends Error {
  public statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'AdultoMayorError';
    this.statusCode = statusCode;
  }
}

export class AdultosService {
  /**
   * Registra un nuevo Adulto Mayor dentro del Centro de Vida del usuario autenticado.
   * Verifica que no exista otro beneficiario con el mismo documento en ese mismo `centro_vida_id`.
   */
  async create(centroVidaId: string, data: CrearAdultoMayorDTO) {
    const numeroDocumento = data.numero_documento.trim();

    // 1. Verificar duplicidad de documento ESTRICTAMENTE en el mismo Centro de Vida
    const existente = await prisma.adultoMayor.findFirst({
      where: {
        centro_vida_id: centroVidaId,
        numero_documento: numeroDocumento,
      },
      select: { id: true, nombres: true, apellidos: true },
    });

    if (existente) {
      throw new AdultoMayorError(
        `Ya existe un adulto mayor registrado con el documento ${numeroDocumento} en este Centro de Vida.`,
        409
      );
    }

    const fechaNacimiento = new Date(data.fecha_nacimiento);
    if (isNaN(fechaNacimiento.getTime())) {
      throw new AdultoMayorError('La fecha de nacimiento proporcionada no es válida.', 400);
    }

    // 2. Crear el registro inyectando obligatoriamente `centro_vida_id`
    return prisma.adultoMayor.create({
      data: {
        centro_vida_id: centroVidaId,
        tipo_documento: data.tipo_documento ?? TipoDocumento.CC,
        numero_documento: numeroDocumento,
        nombres: data.nombres.trim(),
        apellidos: data.apellidos.trim(),
        fecha_nacimiento: fechaNacimiento,
        sexo: data.sexo?.trim(),
        eps: data.eps?.trim(),
        grupo_sanguineo: data.grupo_sanguineo?.trim(),
        direccion: data.direccion?.trim(),
        telefono_contacto: data.telefono_contacto?.trim(),
        acudiente_nombre: data.acudiente_nombre?.trim(),
        acudiente_telefono: data.acudiente_telefono?.trim(),
        acudiente_parentesco: data.acudiente_parentesco?.trim(),
        fecha_ingreso: data.fecha_ingreso ? new Date(data.fecha_ingreso) : new Date(),
        observaciones_generales: data.observaciones_generales?.trim(),
        estado: EstadoAdultoMayor.ACTIVO,
      },
    });
  }

  /**
   * Lista todos los adultos mayores activos pertenecientes exclusivamente al `centro_vida_id`.
   */
  async findAll(centroVidaId: string, incluirInactivos = false) {
    return prisma.adultoMayor.findMany({
      where: {
        centro_vida_id: centroVidaId,
        ...(incluirInactivos ? {} : { estado: EstadoAdultoMayor.ACTIVO }),
      },
      orderBy: [{ apellidos: 'asc' }, { nombres: 'asc' }],
    });
  }

  /**
   * Obtiene el detalle de un Adulto Mayor garantizando que pertenezca al `centro_vida_id`.
   */
  async findOne(centroVidaId: string, adultoId: string) {
    const adulto = await prisma.adultoMayor.findFirst({
      where: {
        id: adultoId,
        centro_vida_id: centroVidaId,
      },
    });

    if (!adulto) {
      throw new AdultoMayorError(
        'Adulto mayor no encontrado en este Centro de Vida.',
        404
      );
    }

    return adulto;
  }

  /**
   * Actualiza los datos de un Adulto Mayor asegurando aislamiento por `centro_vida_id`.
   */
  async update(centroVidaId: string, adultoId: string, data: ActualizarAdultoMayorDTO) {
    // 1. Verificar existencia dentro del mismo tenant
    const actual = await this.findOne(centroVidaId, adultoId);

    // 2. Si cambia el número de documento, validar que no colisione dentro del mismo centro
    if (
      data.numero_documento &&
      data.numero_documento.trim() !== actual.numero_documento
    ) {
      const duplicado = await prisma.adultoMayor.findFirst({
        where: {
          centro_vida_id: centroVidaId,
          numero_documento: data.numero_documento.trim(),
          id: { not: adultoId },
        },
      });

      if (duplicado) {
        throw new AdultoMayorError(
          `Otro adulto mayor en este Centro de Vida ya posee el documento ${data.numero_documento.trim()}.`,
          409
        );
      }
    }

    // 3. Actualizar con filtro compuesto (id + centro_vida_id)
    await prisma.adultoMayor.updateMany({
      where: {
        id: adultoId,
        centro_vida_id: centroVidaId,
      },
      data: {
        ...(data.tipo_documento && { tipo_documento: data.tipo_documento }),
        ...(data.numero_documento && { numero_documento: data.numero_documento.trim() }),
        ...(data.nombres && { nombres: data.nombres.trim() }),
        ...(data.apellidos && { apellidos: data.apellidos.trim() }),
        ...(data.fecha_nacimiento && { fecha_nacimiento: new Date(data.fecha_nacimiento) }),
        ...(data.sexo !== undefined && { sexo: data.sexo?.trim() }),
        ...(data.eps !== undefined && { eps: data.eps?.trim() }),
        ...(data.grupo_sanguineo !== undefined && { grupo_sanguineo: data.grupo_sanguineo?.trim() }),
        ...(data.direccion !== undefined && { direccion: data.direccion?.trim() }),
        ...(data.telefono_contacto !== undefined && { telefono_contacto: data.telefono_contacto?.trim() }),
        ...(data.acudiente_nombre !== undefined && { acudiente_nombre: data.acudiente_nombre?.trim() }),
        ...(data.acudiente_telefono !== undefined && { acudiente_telefono: data.acudiente_telefono?.trim() }),
        ...(data.acudiente_parentesco !== undefined && { acudiente_parentesco: data.acudiente_parentesco?.trim() }),
        ...(data.observaciones_generales !== undefined && {
          observaciones_generales: data.observaciones_generales?.trim(),
        }),
        ...(data.estado && { estado: data.estado }),
      },
    });

    return this.findOne(centroVidaId, adultoId);
  }
}

export const adultosService = new AdultosService();
