import { ValidationError } from '@/src/shared/domain/errors';

export const TARGET_GENDERS = ['MALE', 'FEMALE', 'ALL'] as const;
export type TargetGenderValue = (typeof TARGET_GENDERS)[number];

/** Genero objetivo de la campana (Hombre / Mujer / Todos). */
export class TargetGender {
  readonly value: TargetGenderValue;

  constructor(value: string) {
    const normalized = String(value ?? '').toUpperCase() as TargetGenderValue;
    if (!TARGET_GENDERS.includes(normalized)) {
      throw new ValidationError(`El genero objetivo debe ser uno de: ${TARGET_GENDERS.join(', ')}`, {
        received: value,
      });
    }
    this.value = normalized;
  }

  static all(): TargetGender {
    return new TargetGender('ALL');
  }

  /** ALL acepta cualquier audiencia detectada. */
  matches(gender: string | null | undefined): boolean {
    if (this.value === 'ALL' || !gender) return true;
    return new TargetGender(gender).value === this.value;
  }

  toString(): string {
    return this.value;
  }
}

export const AGE_GROUPS = ['KIDS', 'YOUTH', 'ADULTS', 'SENIORS'] as const;
export type AgeGroupValue = (typeof AGE_GROUPS)[number];

/** Etiquetas de los grupos tal como se muestran en el panel. */
export const AGE_GROUP_LABELS: Record<AgeGroupValue, string> = {
  KIDS: 'Ninos (0-12)',
  YOUTH: 'Jovenes (13-25)',
  ADULTS: 'Adultos (26-55)',
  SENIORS: 'Adultos Mayores (56+)',
};

/**
 * Conjunto de grupos de edad objetivo.
 *
 * El valor "ALL" que envia el formulario se normaliza a los cuatro grupos, de
 * forma que la consulta de disponibilidad no tenga que interpretar comodines.
 */
export class AgeGroupSet {
  readonly values: readonly AgeGroupValue[];

  private constructor(values: readonly AgeGroupValue[]) {
    this.values = values;
  }

  static fromList(input: readonly string[]): AgeGroupSet {
    if (!Array.isArray(input) || input.length === 0) {
      throw new ValidationError('Debe seleccionar al menos un grupo de edad objetivo');
    }

    const normalized = new Set<AgeGroupValue>();

    for (const raw of input) {
      const value = String(raw ?? '').toUpperCase();

      if (value === 'ALL' || value === 'TODOS') {
        AGE_GROUPS.forEach((group) => normalized.add(group));
        continue;
      }
      if (!AGE_GROUPS.includes(value as AgeGroupValue)) {
        throw new ValidationError(
          `Grupo de edad invalido. Valores permitidos: ${[...AGE_GROUPS, 'ALL'].join(', ')}`,
          { received: raw },
        );
      }

      normalized.add(value as AgeGroupValue);
    }

    return new AgeGroupSet(AGE_GROUPS.filter((group) => normalized.has(group)));
  }

  static all(): AgeGroupSet {
    return new AgeGroupSet([...AGE_GROUPS]);
  }

  get coversEveryone(): boolean {
    return this.values.length === AGE_GROUPS.length;
  }

  includes(group: string | null | undefined): boolean {
    if (!group) return true;
    const normalized = String(group).toUpperCase() as AgeGroupValue;
    return this.values.includes(normalized);
  }

  toArray(): AgeGroupValue[] {
    return [...this.values];
  }
}

/** Audiencia objetivo completa: genero + grupos de edad. */
export class TargetAudience {
  constructor(
    readonly gender: TargetGender,
    readonly ageGroups: AgeGroupSet,
  ) {}

  static create(gender: string, ageGroups: readonly string[]): TargetAudience {
    return new TargetAudience(new TargetGender(gender), AgeGroupSet.fromList(ageGroups));
  }

  /** Permite al reproductor filtrar por la audiencia detectada frente a la pantalla. */
  matches(audience: { gender?: string | null; ageGroup?: string | null }): boolean {
    return this.gender.matches(audience.gender) && this.ageGroups.includes(audience.ageGroup);
  }

  toJSON() {
    return {
      gender: this.gender.value,
      ageGroups: this.ageGroups.toArray(),
      coversAllAgeGroups: this.ageGroups.coversEveryone,
    };
  }
}
