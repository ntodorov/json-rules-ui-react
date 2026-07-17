import { getOperatorsForType } from '../../lib/operators';
import { Select } from '../common';
import { useFacts } from '../../hooks/useFacts';
import type { OperatorType } from '../../store/types';

interface OperatorSelectProps {
  factName: string;
  value: OperatorType;
  onChange: (operator: OperatorType) => void;
  className?: string;
}

export function OperatorSelect({
  factName,
  value,
  onChange,
  className,
}: OperatorSelectProps) {
  const { getFactByName } = useFacts();
  const fact = getFactByName(factName);
  const operators = getOperatorsForType(fact?.type || 'string');

  return (
    <Select
      value={value}
      onChange={(e) => onChange(e.target.value as OperatorType)}
      options={operators.map((op) => ({
        value: op.value,
        label: op.phrase,
      }))}
      className={className}
      aria-label="Operator"
    />
  );
}
