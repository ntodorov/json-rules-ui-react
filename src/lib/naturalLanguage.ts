import { getOperatorPhrase } from './operators';
import type { Condition, ConditionGroup } from '../store/types';
import { isConditionGroup } from '../store/types';

function formatValue(value: unknown): string {
  if (value === undefined || value === null || value === '') return '…';
  if (typeof value === 'string') return `"${value}"`;
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (Array.isArray(value)) {
    return value.map((v) => formatValue(v)).join(', ');
  }
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

function describeCondition(condition: Condition): string {
  const fact = condition.fact || 'fact';
  const path = condition.path ? ` (${condition.path})` : '';
  const phrase = getOperatorPhrase(condition.operator);
  return `${fact}${path} ${phrase} ${formatValue(condition.value)}`;
}

function describeGroup(group: ConditionGroup, depth = 0): string {
  if (group.conditions.length === 0) {
    return depth === 0 ? 'When nothing is configured yet' : '(empty group)';
  }

  const parts = group.conditions.map((item) => {
    if (isConditionGroup(item)) {
      return `(${describeGroup(item, depth + 1)})`;
    }
    return describeCondition(item);
  });

  if (group.type === 'not') {
    const target = parts[0] || '…';
    return `not ${target}`;
  }

  const joiner = group.type === 'any' ? ' or ' : ' and ';
  return parts.join(joiner);
}

export function describeRuleConditions(group: ConditionGroup): string {
  if (group.conditions.length === 0) {
    return 'When nothing is configured yet';
  }

  const body = describeGroup(group);
  if (group.type === 'not') {
    return `When ${body}`;
  }
  const prefix =
    group.type === 'any' ? 'When any of the following are true: ' : 'When ';
  return `${prefix}${body}`;
}

export function describeOutcome(
  eventType: string,
  params?: Record<string, unknown>
): string {
  if (!eventType.trim()) return 'Then fire an event';
  const paramKeys = params ? Object.keys(params) : [];
  if (paramKeys.length === 0) return `Then fire “${eventType}”`;
  return `Then fire “${eventType}” with ${paramKeys.length} parameter${
    paramKeys.length === 1 ? '' : 's'
  }`;
}
