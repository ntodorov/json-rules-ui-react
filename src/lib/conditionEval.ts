import type {
  Condition,
  ConditionEvaluation,
  ConditionGroup,
  FactDefinition,
  OperatorType,
} from '../store/types';
import { isConditionGroup } from '../store/types';

function resolvePath(value: unknown, path?: string): unknown {
  if (!path) return value;
  const normalized = path.startsWith('$.')
    ? path.slice(2)
    : path.startsWith('$')
      ? path.slice(1)
      : path;
  if (!normalized) return value;

  const parts = normalized.split('.').filter(Boolean);
  let current: unknown = value;
  for (const part of parts) {
    if (current == null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function evaluateOperator(
  operator: OperatorType,
  factValue: unknown,
  expected: unknown
): boolean {
  switch (operator) {
    case 'equal':
      return factValue === expected;
    case 'notEqual':
      return factValue !== expected;
    case 'lessThan':
      return Number(factValue) < Number(expected);
    case 'lessThanInclusive':
      return Number(factValue) <= Number(expected);
    case 'greaterThan':
      return Number(factValue) > Number(expected);
    case 'greaterThanInclusive':
      return Number(factValue) >= Number(expected);
    case 'in':
      return Array.isArray(expected) && expected.includes(factValue as never);
    case 'notIn':
      return Array.isArray(expected) && !expected.includes(factValue as never);
    case 'contains':
      return Array.isArray(factValue) && factValue.includes(expected as never);
    case 'doesNotContain':
      return Array.isArray(factValue) && !factValue.includes(expected as never);
    default:
      return false;
  }
}

export interface DetailedGroupResult {
  id: string;
  result: boolean;
  children: (DetailedConditionResult | DetailedGroupResult)[];
}

export interface DetailedConditionResult extends ConditionEvaluation {
  id: string;
}

function getDefaultForType(type: string): unknown {
  switch (type) {
    case 'number':
      return 0;
    case 'boolean':
      return false;
    case 'array':
      return [];
    case 'object':
      return {};
    default:
      return '';
  }
}

export function buildFactMap(
  facts: FactDefinition[],
  factValues: Record<string, unknown>
): Record<string, unknown> {
  const allFacts: Record<string, unknown> = {};
  for (const fact of facts) {
    allFacts[fact.name] =
      factValues[fact.name] ?? fact.defaultValue ?? getDefaultForType(fact.type);
  }
  return allFacts;
}

function evaluateCondition(
  condition: Condition,
  factMap: Record<string, unknown>
): DetailedConditionResult {
  const raw = factMap[condition.fact];
  const factValue = resolvePath(raw, condition.path);
  const result =
    !!condition.fact &&
    evaluateOperator(condition.operator, factValue, condition.value);

  return {
    id: condition.id,
    fact: condition.fact,
    operator: condition.operator,
    value: condition.value,
    factValue,
    result,
  };
}

export function evaluateConditionGroup(
  group: ConditionGroup,
  factMap: Record<string, unknown>
): DetailedGroupResult {
  const children = group.conditions.map((item) => {
    if (isConditionGroup(item)) {
      return evaluateConditionGroup(item, factMap);
    }
    return evaluateCondition(item, factMap);
  });

  let result = false;
  if (group.type === 'all') {
    result = children.length > 0 && children.every((c) => c.result);
  } else if (group.type === 'any') {
    result = children.some((c) => c.result);
  } else {
    result = children.length > 0 ? !children[0].result : false;
  }

  return { id: group.id, result, children };
}

export function flattenConditionEvaluations(
  groupResult: DetailedGroupResult
): ConditionEvaluation[] {
  const out: ConditionEvaluation[] = [];
  for (const child of groupResult.children) {
    if ('children' in child) {
      out.push(...flattenConditionEvaluations(child));
    } else {
      out.push(child);
    }
  }
  return out;
}

export function evaluationMapFromGroup(
  groupResult: DetailedGroupResult
): Record<string, boolean> {
  const map: Record<string, boolean> = { [groupResult.id]: groupResult.result };
  for (const child of groupResult.children) {
    if ('children' in child) {
      Object.assign(map, evaluationMapFromGroup(child));
    } else {
      map[child.id] = child.result;
    }
  }
  return map;
}
