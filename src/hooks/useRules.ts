import { useEngineStore } from '../store/engineStore';
import type { Rule } from '../store/types';

export function useRules() {
  const rules = useEngineStore((state) => state.rules);
  const selectedRuleId = useEngineStore((state) => state.selectedRuleId);
  const addRule = useEngineStore((state) => state.addRule);
  const updateRule = useEngineStore((state) => state.updateRule);
  const deleteRule = useEngineStore((state) => state.deleteRule);
  const duplicateRule = useEngineStore((state) => state.duplicateRule);
  const reorderRules = useEngineStore((state) => state.reorderRules);
  const selectRule = useEngineStore((state) => state.selectRule);

  const getRuleById = (id: string): Rule | undefined => {
    return rules.find((r) => r.id === id);
  };

  const selectedRule = selectedRuleId
    ? rules.find((r) => r.id === selectedRuleId)
    : undefined;

  const getEnabledRules = (): Rule[] => {
    return rules.filter((r) => r.enabled);
  };

  const toggleRuleEnabled = (id: string) => {
    const rule = getRuleById(id);
    if (rule) {
      updateRule(id, { enabled: !rule.enabled });
    }
  };

  return {
    rules,
    selectedRuleId,
    selectedRule,
    addRule,
    updateRule,
    deleteRule,
    duplicateRule,
    reorderRules,
    selectRule,
    getRuleById,
    getEnabledRules,
    toggleRuleEnabled,
  };
}
