import { Plus, Trash2, Layers } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { motion, AnimatePresence } from 'framer-motion';
import { Button, Select, Input, Badge } from '../common';
import { OperatorSelect } from './OperatorSelect';
import { ValueInput } from './ValueInput';
import { useFacts } from '../../hooks/useFacts';
import { getOperatorsForType } from '../../lib/operators';
import type {
  Condition,
  ConditionGroup as ConditionGroupType,
} from '../../store/types';
import { isConditionGroup } from '../../store/types';
import { cn } from '../../lib/utils';

interface ClauseBuilderProps {
  group: ConditionGroupType;
  onChange: (group: ConditionGroupType) => void;
  evaluationMap?: Record<string, boolean>;
  depth?: number;
  onRemove?: () => void;
  onRequestCreateFact?: () => void;
}

const GROUP_STYLES = {
  all: 'border-l-sky-600 bg-sky-50/40 dark:bg-sky-950/20',
  any: 'border-l-teal-600 bg-teal-50/40 dark:bg-teal-950/20',
  not: 'border-l-rose-600 bg-rose-50/40 dark:bg-rose-950/20',
};

function defaultValueForFact(
  factType: string | undefined,
  operator: string
): unknown {
  if (operator === 'in' || operator === 'notIn') return [];
  switch (factType) {
    case 'number':
      return 0;
    case 'boolean':
      return true;
    case 'array':
      return [];
    case 'object':
      return {};
    default:
      return '';
  }
}

export function ClauseBuilder({
  group,
  onChange,
  evaluationMap,
  depth = 0,
  onRemove,
  onRequestCreateFact,
}: ClauseBuilderProps) {
  const { facts, getFactByName } = useFacts();
  const groupResult = evaluationMap?.[group.id];

  const addCondition = () => {
    const firstFact = facts[0];
    const operators = getOperatorsForType(firstFact?.type || 'string');
    const operator = operators[0]?.value || 'equal';
    const newCondition: Condition = {
      id: uuidv4(),
      fact: firstFact?.name || '',
      operator,
      value: defaultValueForFact(firstFact?.type, operator),
    };
    onChange({
      ...group,
      conditions: [...group.conditions, newCondition],
    });
  };

  const addGroup = () => {
    const newGroup: ConditionGroupType = {
      id: uuidv4(),
      type: 'all',
      conditions: [],
    };
    onChange({
      ...group,
      conditions: [...group.conditions, newGroup],
    });
  };

  const updateAt = (
    index: number,
    updated: Condition | ConditionGroupType
  ) => {
    const next = [...group.conditions];
    next[index] = updated;
    onChange({ ...group, conditions: next });
  };

  const removeAt = (index: number) => {
    onChange({
      ...group,
      conditions: group.conditions.filter((_, i) => i !== index),
    });
  };

  return (
    <div
      className={cn(
        'rounded-md border border-border/80 border-l-4 p-3',
        GROUP_STYLES[group.type],
        groupResult === true && 'ring-1 ring-teal-500/40',
        groupResult === false && group.conditions.length > 0 && 'ring-1 ring-rose-500/40'
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={group.type}
            onChange={(e) =>
              onChange({
                ...group,
                type: e.target.value as 'all' | 'any' | 'not',
              })
            }
            options={[
              { value: 'all', label: 'Match all (AND)' },
              { value: 'any', label: 'Match any (OR)' },
              { value: 'not', label: 'Negate first (NOT)' },
            ]}
            className="w-44"
            aria-label="Group logic"
          />
          {groupResult !== undefined && group.conditions.length > 0 && (
            <Badge variant={groupResult ? 'success' : 'destructive'}>
              {groupResult ? 'Passing' : 'Failing'}
            </Badge>
          )}
          {group.type === 'not' && (
            <span className="text-xs text-muted-foreground">
              NOT applies to the first child only
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={addCondition}>
            <Plus className="mr-1 h-3 w-3" />
            Condition
          </Button>
          {depth < 4 && (
            <Button variant="outline" size="sm" onClick={addGroup}>
              <Layers className="mr-1 h-3 w-3" />
              Group
            </Button>
          )}
          {onRemove && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onRemove}
              className="h-8 w-8 text-destructive"
              aria-label="Remove group"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <AnimatePresence mode="popLayout">
          {group.conditions.map((item, index) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
            >
              {isConditionGroup(item) ? (
                <ClauseBuilder
                  group={item}
                  onChange={(updated) => updateAt(index, updated)}
                  onRemove={() => removeAt(index)}
                  evaluationMap={evaluationMap}
                  depth={depth + 1}
                  onRequestCreateFact={onRequestCreateFact}
                />
              ) : (
                <ClauseRow
                  condition={item}
                  result={evaluationMap?.[item.id]}
                  showJoiner={
                    index > 0 && group.type !== 'not'
                      ? group.type === 'any'
                        ? 'or'
                        : 'and'
                      : undefined
                  }
                  onChange={(updated) => updateAt(index, updated)}
                  onRemove={() => removeAt(index)}
                  onRequestCreateFact={onRequestCreateFact}
                  getFactByName={getFactByName}
                  facts={facts}
                />
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {group.conditions.length === 0 && (
          <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
            Add a condition to describe when this rule should fire.
            {facts.length === 0 && onRequestCreateFact && (
              <div className="mt-2">
                <Button size="sm" variant="secondary" onClick={onRequestCreateFact}>
                  Create a fact first
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface ClauseRowProps {
  condition: Condition;
  onChange: (condition: Condition) => void;
  onRemove: () => void;
  result?: boolean;
  showJoiner?: 'and' | 'or';
  onRequestCreateFact?: () => void;
  facts: { name: string; type: string }[];
  getFactByName: (name: string) => { type: string } | undefined;
}

function ClauseRow({
  condition,
  onChange,
  onRemove,
  result,
  showJoiner,
  onRequestCreateFact,
  facts,
  getFactByName,
}: ClauseRowProps) {
  const selectedFact = getFactByName(condition.fact);
  const showPath =
    selectedFact?.type === 'object' || selectedFact?.type === 'array';

  const handleFactChange = (factName: string) => {
    if (factName === '__create__') {
      onRequestCreateFact?.();
      return;
    }
    const fact = getFactByName(factName);
    const operators = getOperatorsForType(
      (fact?.type as 'string') || 'string'
    );
    const operator = operators[0]?.value || 'equal';
    onChange({
      ...condition,
      fact: factName,
      operator,
      value: defaultValueForFact(fact?.type, operator),
      path: undefined,
    });
  };

  return (
    <div className="space-y-1">
      {showJoiner && (
        <div className="pl-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {showJoiner}
        </div>
      )}
      <div
        className={cn(
          'flex flex-col gap-2 rounded-md border bg-background p-3 sm:flex-row sm:items-start',
          result === true && 'border-teal-500/50 bg-teal-50/30 dark:bg-teal-950/20',
          result === false && 'border-rose-500/50 bg-rose-50/30 dark:bg-rose-950/20'
        )}
      >
        <div className="grid flex-1 gap-2 sm:grid-cols-3">
          <Select
            value={condition.fact}
            onChange={(e) => handleFactChange(e.target.value)}
            options={[
              ...facts.map((f) => ({ value: f.name, label: f.name })),
              ...(onRequestCreateFact
                ? [{ value: '__create__', label: '+ New fact…' }]
                : []),
            ]}
            placeholder="Select fact"
            aria-label="Fact"
          />
          <OperatorSelect
            factName={condition.fact}
            value={condition.operator}
            onChange={(operator) =>
              onChange({
                ...condition,
                operator,
                value: defaultValueForFact(selectedFact?.type, operator),
              })
            }
          />
          <ValueInput
            factName={condition.fact}
            operator={condition.operator}
            value={condition.value}
            onChange={(value) => onChange({ ...condition, value })}
          />
          {showPath && (
            <Input
              value={condition.path || ''}
              onChange={(e) =>
                onChange({
                  ...condition,
                  path: e.target.value || undefined,
                })
              }
              placeholder="Path e.g. $.property"
              className="sm:col-span-3 font-mono text-sm"
              aria-label="JSON path"
            />
          )}
        </div>
        <div className="flex items-center gap-2 self-end sm:self-start">
          {result !== undefined && (
            <Badge variant={result ? 'success' : 'destructive'} className="text-xs">
              {result ? 'pass' : 'fail'}
            </Badge>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={onRemove}
            className="h-9 w-9 text-muted-foreground hover:text-destructive"
            aria-label="Remove condition"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
