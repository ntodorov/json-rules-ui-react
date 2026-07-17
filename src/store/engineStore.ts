import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { v4 as uuidv4 } from 'uuid';
import type {
  Condition,
  ConditionGroup,
  EngineState,
  FactDefinition,
  Rule,
} from './types';
import { createEmptyRule, isConditionGroup } from './types';

const STORAGE_KEY = 'json-rules-engine-data';

function renameFactInGroup(
  group: ConditionGroup,
  oldName: string,
  newName: string
): void {
  for (const item of group.conditions) {
    if (isConditionGroup(item)) {
      renameFactInGroup(item, oldName, newName);
    } else if ((item as Condition).fact === oldName) {
      (item as Condition).fact = newName;
    }
  }
}

function regenerateConditionIds(group: ConditionGroup): ConditionGroup {
  return {
    ...group,
    id: uuidv4(),
    conditions: group.conditions.map((c) => {
      if (isConditionGroup(c)) return regenerateConditionIds(c);
      return { ...c, id: uuidv4() };
    }),
  };
}

export const useEngineStore = create<EngineState>()(
  immer((set, get) => ({
    facts: [],
    rules: [],
    selectedRuleId: null,
    lastRunResult: undefined,

    addFact: (fact) => {
      const id = uuidv4();
      set((state) => {
        state.facts.push({ ...fact, id });
        get().saveToStorage();
      });
      return id;
    },

    updateFact: (id, updates) =>
      set((state) => {
        const index = state.facts.findIndex((f) => f.id === id);
        if (index === -1) return;

        const previous = state.facts[index];
        if (updates.name && updates.name !== previous.name) {
          for (const rule of state.rules) {
            renameFactInGroup(rule.conditions, previous.name, updates.name);
          }
        }

        state.facts[index] = { ...previous, ...updates };
        get().saveToStorage();
      }),

    renameFact: (id, newName) => {
      get().updateFact(id, { name: newName });
    },

    deleteFact: (id) =>
      set((state) => {
        state.facts = state.facts.filter((f) => f.id !== id);
        get().saveToStorage();
      }),

    addRule: (overrides) => {
      const id = uuidv4();
      const rule = { ...createEmptyRule(overrides), id };
      // Ensure nested condition ids are unique
      rule.conditions = regenerateConditionIds(rule.conditions);
      set((state) => {
        state.rules.push(rule);
        state.selectedRuleId = id;
        get().saveToStorage();
      });
      return id;
    },

    updateRule: (id, updates) =>
      set((state) => {
        const index = state.rules.findIndex((r) => r.id === id);
        if (index !== -1) {
          state.rules[index] = { ...state.rules[index], ...updates };
          get().saveToStorage();
        }
      }),

    deleteRule: (id) =>
      set((state) => {
        state.rules = state.rules.filter((r) => r.id !== id);
        if (state.selectedRuleId === id) {
          state.selectedRuleId = state.rules[0]?.id ?? null;
        }
        get().saveToStorage();
      }),

    duplicateRule: (id) => {
      const rule = get().rules.find((r) => r.id === id);
      if (!rule) return null;

      const newId = uuidv4();
      const newRule: Rule = {
        ...JSON.parse(JSON.stringify(rule)),
        id: newId,
        name: `${rule.name} (Copy)`,
      };
      newRule.conditions = regenerateConditionIds(newRule.conditions);

      set((state) => {
        state.rules.push(newRule);
        state.selectedRuleId = newId;
        get().saveToStorage();
      });
      return newId;
    },

    reorderRules: (startIndex, endIndex) =>
      set((state) => {
        const [removed] = state.rules.splice(startIndex, 1);
        state.rules.splice(endIndex, 0, removed);
        get().saveToStorage();
      }),

    selectRule: (id) =>
      set((state) => {
        state.selectedRuleId = id;
      }),

    setLastRunResult: (result) =>
      set((state) => {
        state.lastRunResult = result;
      }),

    clearLastRunResult: () =>
      set((state) => {
        state.lastRunResult = undefined;
      }),

    importData: (data) =>
      set((state) => {
        state.facts = data.facts;
        state.rules = data.rules;
        state.selectedRuleId = data.rules[0]?.id ?? null;
        state.lastRunResult = undefined;
        get().saveToStorage();
      }),

    applyTemplate: (facts, rules) =>
      set((state) => {
        state.facts = facts;
        state.rules = rules;
        state.selectedRuleId = rules[0]?.id ?? null;
        state.lastRunResult = undefined;
        get().saveToStorage();
      }),

    exportData: () => {
      const state = get();
      return {
        facts: state.facts,
        rules: state.rules,
      };
    },

    loadFromStorage: () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const data = JSON.parse(stored);
          set((state) => {
            state.facts = (data.facts || []) as FactDefinition[];
            state.rules = (data.rules || []) as Rule[];
            state.selectedRuleId = state.rules[0]?.id ?? null;
          });
        }
      } catch (error) {
        console.error('Failed to load from storage:', error);
      }
    },

    saveToStorage: () => {
      try {
        const state = get();
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            facts: state.facts,
            rules: state.rules,
          })
        );
      } catch (error) {
        console.error('Failed to save to storage:', error);
      }
    },

    reset: () =>
      set((state) => {
        state.facts = [];
        state.rules = [];
        state.selectedRuleId = null;
        state.lastRunResult = undefined;
        localStorage.removeItem(STORAGE_KEY);
      }),
  }))
);
