import { useMemo, useState } from 'react';
import {
  Copy,
  Trash2,
  ChevronDown,
  ChevronRight,
  Plus,
} from 'lucide-react';
import {
  Button,
  Input,
  Textarea,
  Label,
  Switch,
  Badge,
} from '../common';
import { ClauseBuilder } from '../conditions/ClauseBuilder';
import { useRules } from '../../hooks/useRules';
import {
  describeOutcome,
  describeRuleConditions,
} from '../../lib/naturalLanguage';
import {
  buildFactMap,
  evaluateConditionGroup,
  evaluationMapFromGroup,
} from '../../lib/conditionEval';
import { useFacts } from '../../hooks/useFacts';
import type { RuleEvent } from '../../store/types';
import toast from 'react-hot-toast';
import { cn } from '../../lib/utils';

interface RuleWorkspaceProps {
  factValues: Record<string, unknown>;
  onRequestCreateFact: () => void;
}

export function RuleWorkspace({
  factValues,
  onRequestCreateFact,
}: RuleWorkspaceProps) {
  const {
    rules,
    selectedRule,
    selectedRuleId,
    selectRule,
    addRule,
    updateRule,
    deleteRule,
    duplicateRule,
  } = useRules();
  const { facts } = useFacts();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const evaluationMap = useMemo(() => {
    if (!selectedRule) return undefined;
    const factMap = buildFactMap(facts, factValues);
    const detailed = evaluateConditionGroup(selectedRule.conditions, factMap);
    return evaluationMapFromGroup(detailed);
  }, [selectedRule, facts, factValues]);

  if (rules.length === 0) {
    return null;
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 overflow-x-auto border-b px-3 py-2">
        {rules.map((rule) => {
          const active = rule.id === selectedRuleId;
          return (
            <button
              key={rule.id}
              type="button"
              onClick={() => selectRule(rule.id)}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-md border px-3 py-1.5 text-sm transition-colors',
                active
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-background hover:bg-accent',
                !rule.enabled && 'opacity-60'
              )}
            >
              <span className="max-w-[140px] truncate">{rule.name}</span>
              {!rule.enabled && (
                <Badge variant="secondary" className="text-[10px]">
                  off
                </Badge>
              )}
            </button>
          );
        })}
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            addRule();
            toast.success('Rule created');
          }}
          aria-label="Add rule"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {selectedRule ? (
        <div className="flex-1 space-y-6 overflow-y-auto p-4 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-3">
              <Input
                value={selectedRule.name}
                onChange={(e) =>
                  updateRule(selectedRule.id, { name: e.target.value })
                }
                className="h-11 border-0 bg-transparent px-0 text-2xl font-semibold shadow-none focus-visible:ring-0"
                aria-label="Rule name"
              />
              <Textarea
                value={selectedRule.description || ''}
                onChange={(e) =>
                  updateRule(selectedRule.id, {
                    description: e.target.value || undefined,
                  })
                }
                placeholder="Optional description — what should this rule decide?"
                rows={2}
                className="resize-none border-dashed"
              />
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Enabled</span>
                <Switch
                  checked={selectedRule.enabled}
                  onCheckedChange={(checked) =>
                    updateRule(selectedRule.id, { enabled: checked })
                  }
                  aria-label="Enable rule"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  duplicateRule(selectedRule.id);
                  toast.success('Rule duplicated');
                }}
                aria-label="Duplicate rule"
              >
                <Copy className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="text-destructive"
                onClick={() => {
                  deleteRule(selectedRule.id);
                  toast.success('Rule deleted');
                }}
                aria-label="Delete rule"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                When
              </h3>
            </div>
            <p className="rounded-md bg-muted/50 px-3 py-2 text-sm leading-relaxed">
              {describeRuleConditions(selectedRule.conditions)}
            </p>
            <ClauseBuilder
              group={selectedRule.conditions}
              onChange={(conditions) =>
                updateRule(selectedRule.id, { conditions })
              }
              evaluationMap={evaluationMap}
              onRequestCreateFact={onRequestCreateFact}
            />
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Then
            </h3>
            <p className="rounded-md bg-muted/50 px-3 py-2 text-sm leading-relaxed">
              {describeOutcome(
                selectedRule.event.type,
                selectedRule.event.params
              )}
            </p>
            <OutcomeEditor
              event={selectedRule.event}
              onChange={(event) => updateRule(selectedRule.id, { event })}
            />
          </section>

          <section className="border-t pt-4">
            <button
              type="button"
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              {showAdvanced ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
              Advanced
            </button>
            {showAdvanced && (
              <div className="mt-3 max-w-xs space-y-2">
                <Label htmlFor="priority">Priority (higher runs first)</Label>
                <Input
                  id="priority"
                  type="number"
                  min={0}
                  value={selectedRule.priority}
                  onChange={(e) =>
                    updateRule(selectedRule.id, {
                      priority: parseInt(e.target.value, 10) || 1,
                    })
                  }
                />
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">
          Select a rule to edit
        </div>
      )}
    </div>
  );
}

function OutcomeEditor({
  event,
  onChange,
}: {
  event: RuleEvent;
  onChange: (event: RuleEvent) => void;
}) {
  const params = event.params || {};
  const entries = Object.entries(params);
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');

  const addParam = () => {
    if (!key.trim()) return;
    let parsed: unknown = value;
    try {
      parsed = JSON.parse(value);
    } catch {
      // string
    }
    onChange({
      ...event,
      params: { ...params, [key.trim()]: parsed },
    });
    setKey('');
    setValue('');
  };

  return (
    <div className="space-y-4 rounded-md border bg-background p-4">
      <div className="space-y-2">
        <Label htmlFor="event-type">Event type</Label>
        <Input
          id="event-type"
          value={event.type}
          onChange={(e) => onChange({ ...event, type: e.target.value })}
          placeholder="e.g. apply-discount"
        />
      </div>

      <div className="space-y-2">
        <Label>Parameters</Label>
        {entries.map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <Input value={k} disabled className="w-36 bg-muted" />
            <Input
              value={typeof v === 'string' ? v : JSON.stringify(v)}
              onChange={(e) => {
                let parsed: unknown = e.target.value;
                try {
                  parsed = JSON.parse(e.target.value);
                } catch {
                  // keep string
                }
                onChange({
                  ...event,
                  params: { ...params, [k]: parsed },
                });
              }}
              className="flex-1"
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                const next = { ...params };
                delete next[k];
                onChange({
                  ...event,
                  params: Object.keys(next).length ? next : undefined,
                });
              }}
              aria-label={`Remove ${k}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <div className="flex gap-2">
          <Input
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="key"
            className="w-36"
          />
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="value"
            className="flex-1"
            onKeyDown={(e) => e.key === 'Enter' && addParam()}
          />
          <Button variant="outline" onClick={addParam}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
