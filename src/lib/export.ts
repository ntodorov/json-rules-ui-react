import type {
  Condition,
  ConditionGroup,
  FactDefinition,
  Rule,
} from '../store/types';
import { isConditionGroup } from '../store/types';

function stripCondition(condition: Condition) {
  const result: Record<string, unknown> = {
    fact: condition.fact,
    operator: condition.operator,
    value: condition.value,
  };
  if (condition.path) result.path = condition.path;
  if (condition.params) result.params = condition.params;
  return result;
}

function stripConditionGroup(group: ConditionGroup): Record<string, unknown> {
  const converted = group.conditions.map((c) => {
    if (isConditionGroup(c)) return stripConditionGroup(c);
    return stripCondition(c);
  });

  if (group.type === 'all') return { all: converted };
  if (group.type === 'any') return { any: converted };
  return { not: converted[0] ?? { all: [] } };
}

/** Clean json-rules-engine rules array (no UI ids). */
export function exportEngineRules(rules: Rule[]) {
  return rules
    .filter((r) => r.enabled)
    .map((rule) => ({
      name: rule.name,
      priority: rule.priority,
      conditions: stripConditionGroup(rule.conditions),
      event: {
        type: rule.event.type,
        ...(rule.event.params && Object.keys(rule.event.params).length > 0
          ? { params: rule.event.params }
          : {}),
      },
    }));
}

/** Round-trip project file with UI metadata. */
export function exportProject(facts: FactDefinition[], rules: Rule[]) {
  return {
    version: 1,
    facts,
    rules,
  };
}
