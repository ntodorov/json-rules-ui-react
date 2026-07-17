import type { FactType, OperatorType } from '../store/types';

export interface OperatorDefinition {
  value: OperatorType;
  label: string;
  phrase: string;
  description: string;
  supportedTypes: FactType[];
}

export const OPERATORS: OperatorDefinition[] = [
  {
    value: 'equal',
    label: 'Equals',
    phrase: 'is',
    description: 'Checks if values are equal',
    supportedTypes: ['string', 'number', 'boolean', 'object'],
  },
  {
    value: 'notEqual',
    label: 'Not Equal',
    phrase: 'is not',
    description: 'Checks if values are not equal',
    supportedTypes: ['string', 'number', 'boolean', 'object'],
  },
  {
    value: 'lessThan',
    label: 'Less Than',
    phrase: 'is less than',
    description: 'Checks if value is less than',
    supportedTypes: ['number'],
  },
  {
    value: 'lessThanInclusive',
    label: 'Less Than or Equal',
    phrase: 'is at most',
    description: 'Checks if value is less than or equal',
    supportedTypes: ['number'],
  },
  {
    value: 'greaterThan',
    label: 'Greater Than',
    phrase: 'is greater than',
    description: 'Checks if value is greater than',
    supportedTypes: ['number'],
  },
  {
    value: 'greaterThanInclusive',
    label: 'Greater Than or Equal',
    phrase: 'is at least',
    description: 'Checks if value is greater than or equal',
    supportedTypes: ['number'],
  },
  {
    value: 'in',
    label: 'In',
    phrase: 'is one of',
    description: 'Checks if value is in array',
    supportedTypes: ['string', 'number'],
  },
  {
    value: 'notIn',
    label: 'Not In',
    phrase: 'is not one of',
    description: 'Checks if value is not in array',
    supportedTypes: ['string', 'number'],
  },
  {
    value: 'contains',
    label: 'Contains',
    phrase: 'contains',
    description: 'Checks if array contains value',
    supportedTypes: ['array'],
  },
  {
    value: 'doesNotContain',
    label: 'Does Not Contain',
    phrase: 'does not contain',
    description: 'Checks if array does not contain value',
    supportedTypes: ['array'],
  },
];

export function getOperatorsForType(factType: FactType): OperatorDefinition[] {
  return OPERATORS.filter((op) => op.supportedTypes.includes(factType));
}

export function getOperatorLabel(operator: OperatorType): string {
  return OPERATORS.find((o) => o.value === operator)?.label || operator;
}

export function getOperatorPhrase(operator: OperatorType): string {
  return OPERATORS.find((o) => o.value === operator)?.phrase || operator;
}
