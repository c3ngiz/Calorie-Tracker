import type { UnitSystem } from '@/types/models';
import { roundMacro } from '@/utils/macros';

export const KG_TO_LB = 2.2046226218;
export const ML_TO_FL_OZ = 0.0338140227;

export function getWeightUnitLabel(unitSystem: UnitSystem): string {
  return unitSystem === 'imperial' ? 'lb' : 'kg';
}

export function getWaterUnitLabel(unitSystem: UnitSystem): string {
  return unitSystem === 'imperial' ? 'fl oz' : 'ml';
}

export function toWeightDisplay(weightKg: number, unitSystem: UnitSystem): number {
  if (unitSystem === 'imperial') {
    return roundMacro(weightKg * KG_TO_LB, 1);
  }
  return roundMacro(weightKg, 1);
}

export function fromWeightInputToKg(value: number, unitSystem: UnitSystem): number {
  if (unitSystem === 'imperial') {
    return roundMacro(value / KG_TO_LB, 2);
  }
  return roundMacro(value, 1);
}

export function toWaterDisplay(amountMl: number, unitSystem: UnitSystem): number {
  if (unitSystem === 'imperial') {
    return Math.round(amountMl * ML_TO_FL_OZ);
  }
  return Math.round(amountMl);
}

export function fromWaterInputToMl(value: number, unitSystem: UnitSystem): number {
  if (unitSystem === 'imperial') {
    return Math.round(value / ML_TO_FL_OZ);
  }
  return Math.round(value);
}

export function getUnitsSummaryText(unitSystem: UnitSystem): string {
  return unitSystem === 'imperial'
    ? 'Pounds and fluid ounces'
    : 'Kilograms and milliliters';
}
