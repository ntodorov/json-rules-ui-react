import { useFacts } from '../../hooks/useFacts';
import { Input, Textarea, Select } from '../common';
import type { OperatorType } from '../../store/types';

interface ValueInputProps {
  factName: string;
  operator: OperatorType;
  value: unknown;
  onChange: (value: unknown) => void;
}

export function ValueInput({
  factName,
  operator,
  value,
  onChange,
}: ValueInputProps) {
  const { getFactByName } = useFacts();
  const fact = getFactByName(factName);
  const factType = fact?.type || 'string';
  const isArrayInput = operator === 'in' || operator === 'notIn';

  if (isArrayInput) {
    const stringValue = Array.isArray(value)
      ? value.join(', ')
      : typeof value === 'string'
        ? value
        : '';

    return (
      <Input
        value={stringValue}
        onChange={(e) => {
          const parts = e.target.value
            .split(',')
            .map((p) => p.trim())
            .filter(Boolean);
          if (factType === 'number') {
            onChange(parts.map((p) => Number(p)));
          } else {
            onChange(parts);
          }
        }}
        placeholder="value1, value2"
        aria-label="Comparison value"
      />
    );
  }

  switch (factType) {
    case 'number':
      return (
        <Input
          type="number"
          value={(value as number) ?? ''}
          onChange={(e) =>
            onChange(e.target.value === '' ? '' : parseFloat(e.target.value))
          }
          placeholder="0"
          aria-label="Comparison value"
        />
      );

    case 'boolean':
      return (
        <Select
          value={String(value ?? 'true')}
          onChange={(e) => onChange(e.target.value === 'true')}
          options={[
            { value: 'true', label: 'true' },
            { value: 'false', label: 'false' },
          ]}
          aria-label="Comparison value"
        />
      );

    case 'array':
    case 'object': {
      const jsonValue =
        typeof value === 'string' ? value : JSON.stringify(value ?? (factType === 'array' ? [] : {}), null, 0);

      return (
        <Textarea
          value={jsonValue}
          onChange={(e) => {
            try {
              onChange(JSON.parse(e.target.value));
            } catch {
              onChange(e.target.value);
            }
          }}
          placeholder={
            factType === 'array' ? '["item1", "item2"]' : '{"key": "value"}'
          }
          rows={2}
          className="font-mono text-sm"
          aria-label="Comparison value"
        />
      );
    }

    default:
      return (
        <Input
          value={(value as string) ?? ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="value"
          aria-label="Comparison value"
        />
      );
  }
}
