import { useEngineStore } from '../store/engineStore';

export function useEngine() {
  const facts = useEngineStore((state) => state.facts);
  const rules = useEngineStore((state) => state.rules);
  const selectedRuleId = useEngineStore((state) => state.selectedRuleId);
  const lastRunResult = useEngineStore((state) => state.lastRunResult);
  const setLastRunResult = useEngineStore((state) => state.setLastRunResult);
  const clearLastRunResult = useEngineStore(
    (state) => state.clearLastRunResult
  );
  const importData = useEngineStore((state) => state.importData);
  const exportData = useEngineStore((state) => state.exportData);
  const applyTemplate = useEngineStore((state) => state.applyTemplate);
  const selectRule = useEngineStore((state) => state.selectRule);
  const loadFromStorage = useEngineStore((state) => state.loadFromStorage);
  const saveToStorage = useEngineStore((state) => state.saveToStorage);
  const reset = useEngineStore((state) => state.reset);

  return {
    facts,
    rules,
    selectedRuleId,
    lastRunResult,
    setLastRunResult,
    clearLastRunResult,
    importData,
    exportData,
    applyTemplate,
    selectRule,
    loadFromStorage,
    saveToStorage,
    reset,
  };
}
