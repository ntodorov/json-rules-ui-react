import { useEffect, useMemo, useState } from 'react';
import {
  Play,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Button, Badge, Input, Select, Textarea, Label } from '../common';
import { useEngine } from '../../hooks/useEngine';
import { runEngine } from '../../lib/engine';
import {
  buildFactMap,
  evaluateConditionGroup,
} from '../../lib/conditionEval';
import toast from 'react-hot-toast';
import { cn } from '../../lib/utils';

interface LiveTestPanelProps {
  factValues: Record<string, unknown>;
  onFactValuesChange: (values: Record<string, unknown>) => void;
  autoRun: boolean;
}

export function LiveTestPanel({
  factValues,
  onFactValuesChange,
  autoRun,
}: LiveTestPanelProps) {
  const { facts, rules, lastRunResult, setLastRunResult } = useEngine();
  const [isRunning, setIsRunning] = useState(false);

  const preview = useMemo(() => {
    if (!rules.length) return null;
    const factMap = buildFactMap(facts, factValues);
    return rules
      .filter((r) => r.enabled)
      .map((rule) => {
        const detailed = evaluateConditionGroup(rule.conditions, factMap);
        return {
          ruleId: rule.id,
          ruleName: rule.name,
          success: detailed.result && rule.conditions.conditions.length > 0,
          empty: rule.conditions.conditions.length === 0,
        };
      });
  }, [facts, rules, factValues]);

  const run = async (opts?: { silent?: boolean }) => {
    if (!rules.length) {
      if (!opts?.silent) toast.error('Add a rule first');
      return;
    }
    setIsRunning(true);
    try {
      const result = await runEngine(rules, facts, factValues);
      setLastRunResult(result);
      if (!opts?.silent && result.events.length > 0) {
        toast.success(`${result.events.length} event(s) triggered`);
      }
    } catch {
      if (!opts?.silent) toast.error('Failed to run engine');
    } finally {
      setIsRunning(false);
    }
  };

  useEffect(() => {
    if (!autoRun || !rules.length) return;
    const handle = window.setTimeout(() => {
      void run({ silent: true });
    }, 450);
    return () => window.clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [factValues, rules, facts, autoRun]);

  const setFactValue = (name: string, value: unknown) => {
    onFactValuesChange({ ...factValues, [name]: value });
  };

  return (
    <aside className="flex h-full flex-col border-l bg-muted/10">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold tracking-wide">Live test</h2>
        </div>
        <Button size="sm" onClick={() => void run()} disabled={isRunning || !rules.length}>
          <Play className="mr-1 h-3.5 w-3.5" />
          {isRunning ? 'Running…' : 'Run'}
        </Button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Fact values
          </h3>
          {facts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No facts yet. Add facts in Schema or from a condition.
            </p>
          ) : (
            facts.map((fact) => (
              <FactValueField
                key={fact.id}
                name={fact.name}
                type={fact.type}
                value={
                  factValues[fact.name] ??
                  fact.defaultValue ??
                  (fact.type === 'boolean'
                    ? false
                    : fact.type === 'number'
                      ? 0
                      : fact.type === 'array'
                        ? []
                        : fact.type === 'object'
                          ? {}
                          : '')
                }
                onChange={(v) => setFactValue(fact.name, v)}
              />
            ))
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Rule outcomes
            </h3>
            {lastRunResult && (
              <Badge variant="outline" className="text-[10px]">
                <Clock className="mr-1 h-3 w-3" />
                {lastRunResult.executionTime.toFixed(1)}ms
              </Badge>
            )}
          </div>

          {(preview || []).map((item) => (
            <div
              key={item.ruleId}
              className={cn(
                'flex items-center gap-2 rounded-md border px-3 py-2 text-sm',
                item.empty
                  ? 'border-dashed text-muted-foreground'
                  : item.success
                    ? 'border-teal-300 bg-teal-50/50 dark:border-teal-800 dark:bg-teal-950/20'
                    : 'border-rose-300 bg-rose-50/50 dark:border-rose-800 dark:bg-rose-950/20'
              )}
            >
              {item.empty ? (
                <span className="text-xs">No conditions</span>
              ) : item.success ? (
                <CheckCircle2 className="h-4 w-4 text-teal-600" />
              ) : (
                <XCircle className="h-4 w-4 text-rose-600" />
              )}
              <span className="truncate font-medium">{item.ruleName}</span>
              <Badge
                variant={
                  item.empty
                    ? 'secondary'
                    : item.success
                      ? 'success'
                      : 'destructive'
                }
                className="ml-auto text-[10px]"
              >
                {item.empty ? 'empty' : item.success ? 'pass' : 'fail'}
              </Badge>
            </div>
          ))}

          {lastRunResult && lastRunResult.events.length > 0 && (
            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Triggered events
              </h4>
              {lastRunResult.events.map((event, index) => (
                <div
                  key={`${event.type}-${index}`}
                  className="rounded-md border bg-background p-3"
                >
                  <div className="font-medium">{event.type}</div>
                  {event.params && (
                    <pre className="mt-2 overflow-auto rounded bg-muted p-2 text-[11px]">
                      {JSON.stringify(event.params, null, 2)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          )}

          {lastRunResult && lastRunResult.events.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No events triggered for the current values.
            </p>
          )}
        </section>
      </div>
    </aside>
  );
}

function FactValueField({
  name,
  type,
  value,
  onChange,
}: {
  name: string;
  type: string;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={`live-${name}`} className="font-mono text-xs">
        {name}
      </Label>
      {type === 'boolean' ? (
        <Select
          id={`live-${name}`}
          value={String(value)}
          onChange={(e) => onChange(e.target.value === 'true')}
          options={[
            { value: 'true', label: 'true' },
            { value: 'false', label: 'false' },
          ]}
        />
      ) : type === 'number' ? (
        <Input
          id={`live-${name}`}
          type="number"
          value={value as number}
          onChange={(e) =>
            onChange(e.target.value === '' ? 0 : parseFloat(e.target.value))
          }
        />
      ) : type === 'array' || type === 'object' ? (
        <Textarea
          id={`live-${name}`}
          className="font-mono text-xs"
          rows={2}
          value={
            typeof value === 'string' ? value : JSON.stringify(value ?? null)
          }
          onChange={(e) => {
            try {
              onChange(JSON.parse(e.target.value));
            } catch {
              onChange(e.target.value);
            }
          }}
        />
      ) : (
        <Input
          id={`live-${name}`}
          value={(value as string) ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
