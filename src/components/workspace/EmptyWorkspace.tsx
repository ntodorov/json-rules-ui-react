import { Plus, Sparkles } from 'lucide-react';
import { Button } from '../common';
import { RULE_TEMPLATES, materializeTemplate } from '../../lib/templates';
import { useEngine } from '../../hooks/useEngine';
import { useRules } from '../../hooks/useRules';
import toast from 'react-hot-toast';

export function EmptyWorkspace() {
  const { applyTemplate } = useEngine();
  const { addRule } = useRules();

  return (
    <div className="flex h-full flex-col items-center justify-center overflow-y-auto p-6">
      <div className="w-full max-w-2xl space-y-8 text-center">
        <div className="space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Sparkles className="h-6 w-6 text-foreground" />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Build a rule in plain language
          </h2>
          <p className="text-muted-foreground">
            Start from a template or a blank rule. Facts live in Schema; test
            values and outcomes stay visible on the right.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            onClick={() => {
              addRule({ name: 'New rule' });
              toast.success('Blank rule created');
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Start blank rule
          </Button>
        </div>

        <div className="grid gap-3 text-left sm:grid-cols-3">
          {RULE_TEMPLATES.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => {
                const { facts, rules } = materializeTemplate(template);
                applyTemplate(facts, rules);
                toast.success(`Loaded “${template.name}”`);
              }}
              className="rounded-lg border bg-background p-4 text-left transition-colors hover:border-primary hover:bg-accent/40"
            >
              <div className="font-medium">{template.name}</div>
              <p className="mt-1 text-sm text-muted-foreground">
                {template.description}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
