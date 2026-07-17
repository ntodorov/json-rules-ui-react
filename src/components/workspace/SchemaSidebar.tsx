import { useState } from 'react';
import { Plus, Trash2, Pencil, Check, X, Database } from 'lucide-react';
import {
  Button,
  Input,
  Select,
  Badge,
  Label,
  Textarea,
} from '../common';
import { useFacts } from '../../hooks/useFacts';
import { useRules } from '../../hooks/useRules';
import type { FactDefinition, FactType } from '../../store/types';
import { isConditionGroup } from '../../store/types';
import toast from 'react-hot-toast';
import { cn } from '../../lib/utils';

const TYPE_OPTIONS: { value: FactType; label: string }[] = [
  { value: 'string', label: 'String' },
  { value: 'number', label: 'Number' },
  { value: 'boolean', label: 'Boolean' },
  { value: 'array', label: 'Array' },
  { value: 'object', label: 'Object' },
];

function collectUsedFacts(rules: ReturnType<typeof useRules>['rules']) {
  const used = new Set<string>();
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (isConditionGroup(node as never)) {
      for (const c of (node as { conditions: unknown[] }).conditions) walk(c);
    } else if ('fact' in (node as Record<string, unknown>)) {
      used.add((node as { fact: string }).fact);
    }
  };
  for (const rule of rules) walk(rule.conditions);
  return used;
}

function defaultForType(type: FactType): unknown {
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

interface SchemaSidebarProps {
  highlightCreate?: boolean;
  onCreated?: () => void;
}

export function SchemaSidebar({
  highlightCreate,
  onCreated,
}: SchemaSidebarProps) {
  const { facts, addFact, updateFact, deleteFact, isFactNameUnique } =
    useFacts();
  const { rules } = useRules();
  const usedFacts = collectUsedFacts(rules);
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <aside className="flex h-full flex-col border-r bg-muted/20">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold tracking-wide">Schema</h2>
          <span className="text-xs text-muted-foreground">({facts.length})</span>
        </div>
        <Button
          size="sm"
          variant={highlightCreate ? 'default' : 'outline'}
          onClick={() => {
            setIsCreating(true);
            setEditingId(null);
          }}
          className={cn(highlightCreate && 'animate-pulse')}
        >
          <Plus className="mr-1 h-3 w-3" />
          Fact
        </Button>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {isCreating && (
          <FactEditor
            existingNames={facts.map((f) => f.name)}
            onCancel={() => setIsCreating(false)}
            onSave={(fact) => {
              if (!isFactNameUnique(fact.name)) {
                toast.error('Fact name already exists');
                return;
              }
              addFact(fact);
              setIsCreating(false);
              toast.success(`Fact “${fact.name}” added`);
              onCreated?.();
            }}
          />
        )}

        {facts.length === 0 && !isCreating && (
          <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
            Facts are the typed inputs your rules read. Add one, or create a
            rule and add facts as you go.
          </div>
        )}

        {facts.map((fact) =>
          editingId === fact.id ? (
            <FactEditor
              key={fact.id}
              initial={fact}
              existingNames={facts.map((f) => f.name)}
              onCancel={() => setEditingId(null)}
              onSave={(updates) => {
                if (!isFactNameUnique(updates.name, fact.id)) {
                  toast.error('Fact name already exists');
                  return;
                }
                updateFact(fact.id, updates);
                setEditingId(null);
                toast.success(`Fact “${updates.name}” updated`);
              }}
            />
          ) : (
            <FactItem
              key={fact.id}
              fact={fact}
              isUsed={usedFacts.has(fact.name)}
              onEdit={() => {
                setEditingId(fact.id);
                setIsCreating(false);
              }}
              onDelete={() => {
                if (usedFacts.has(fact.name)) {
                  toast.error('Cannot delete a fact used in rules');
                  return;
                }
                deleteFact(fact.id);
                toast.success(`Fact “${fact.name}” deleted`);
              }}
            />
          )
        )}
      </div>
    </aside>
  );
}

function FactItem({
  fact,
  isUsed,
  onEdit,
  onDelete,
}: {
  fact: FactDefinition;
  isUsed: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group rounded-md border bg-background p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <code className="truncate text-sm font-semibold">{fact.name}</code>
            <Badge variant="secondary" className="text-[10px] uppercase">
              {fact.type}
            </Badge>
            {isUsed && (
              <Badge variant="outline" className="text-[10px]">
                in use
              </Badge>
            )}
          </div>
          {fact.description && (
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {fact.description}
            </p>
          )}
          {fact.defaultValue !== undefined && (
            <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
              default: {JSON.stringify(fact.defaultValue)}
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onEdit}
            aria-label={`Edit ${fact.name}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-destructive"
            onClick={onDelete}
            aria-label={`Delete ${fact.name}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function FactEditor({
  initial,
  existingNames,
  onSave,
  onCancel,
}: {
  initial?: FactDefinition;
  existingNames: string[];
  onSave: (fact: Omit<FactDefinition, 'id'>) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [type, setType] = useState<FactType>(initial?.type ?? 'string');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [defaultText, setDefaultText] = useState(() => {
    if (initial?.defaultValue === undefined) return '';
    return typeof initial.defaultValue === 'string'
      ? initial.defaultValue
      : JSON.stringify(initial.defaultValue);
  });
  const [error, setError] = useState<string | null>(null);

  const parseDefault = (): unknown => {
    if (defaultText.trim() === '') return undefined;
    if (type === 'string') return defaultText;
    if (type === 'number') {
      const n = Number(defaultText);
      return Number.isFinite(n) ? n : 0;
    }
    if (type === 'boolean') return defaultText === 'true';
    try {
      return JSON.parse(defaultText);
    } catch {
      return type === 'array' ? [] : {};
    }
  };

  const submit = () => {
    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(name)) {
      setError('Use a letter-first name: letters, numbers, underscores');
      return;
    }
    if (
      existingNames.some(
        (n) =>
          n.toLowerCase() === name.toLowerCase() &&
          n.toLowerCase() !== initial?.name.toLowerCase()
      )
    ) {
      setError('Name already taken');
      return;
    }
    onSave({
      name,
      type,
      description: description || undefined,
      defaultValue: parseDefault() ?? defaultForType(type),
    });
  };

  return (
    <div className="space-y-3 rounded-md border border-primary/30 bg-background p-3 shadow-sm">
      <div className="space-y-1">
        <Label htmlFor="fact-name">Name</Label>
        <Input
          id="fact-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          placeholder="age"
          autoFocus
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="fact-type">Type</Label>
        <Select
          id="fact-type"
          value={type}
          onChange={(e) => setType(e.target.value as FactType)}
          options={TYPE_OPTIONS}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="fact-default">Default</Label>
        {type === 'boolean' ? (
          <Select
            id="fact-default"
            value={defaultText || 'false'}
            onChange={(e) => setDefaultText(e.target.value)}
            options={[
              { value: 'true', label: 'true' },
              { value: 'false', label: 'false' },
            ]}
          />
        ) : (
          <Input
            id="fact-default"
            value={defaultText}
            onChange={(e) => setDefaultText(e.target.value)}
            placeholder={type === 'number' ? '0' : 'default value'}
            className={type === 'array' || type === 'object' ? 'font-mono' : ''}
          />
        )}
      </div>
      <div className="space-y-1">
        <Label htmlFor="fact-desc">Description</Label>
        <Textarea
          id="fact-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          placeholder="What this fact represents"
        />
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          <X className="mr-1 h-3 w-3" />
          Cancel
        </Button>
        <Button size="sm" onClick={submit}>
          <Check className="mr-1 h-3 w-3" />
          Save
        </Button>
      </div>
    </div>
  );
}
