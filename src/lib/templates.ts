import { v4 as uuidv4 } from 'uuid';
import type { FactDefinition, Rule } from '../store/types';

export interface RuleTemplate {
  id: string;
  name: string;
  description: string;
  facts: Omit<FactDefinition, 'id'>[];
  rules: Omit<Rule, 'id'>[];
}

export const RULE_TEMPLATES: RuleTemplate[] = [
  {
    id: 'adult-access',
    name: 'Adult access',
    description: 'Allow access when age is at least 18',
    facts: [
      {
        name: 'age',
        type: 'number',
        defaultValue: 21,
        description: 'Customer age in years',
      },
      {
        name: 'country',
        type: 'string',
        defaultValue: 'US',
        description: 'ISO country code',
      },
    ],
    rules: [
      {
        name: 'Allow adult access',
        description: 'Grant access for adults',
        priority: 1,
        enabled: true,
        conditions: {
          id: 'root',
          type: 'all',
          conditions: [
            {
              id: 'c1',
              fact: 'age',
              operator: 'greaterThanInclusive',
              value: 18,
            },
          ],
        },
        event: {
          type: 'allow-access',
          params: { reason: 'Age requirement met' },
        },
      },
    ],
  },
  {
    id: 'loyalty-discount',
    name: 'Loyalty discount',
    description: 'Apply discount for VIP members with large carts',
    facts: [
      {
        name: 'memberTier',
        type: 'string',
        defaultValue: 'vip',
        description: 'Membership tier',
      },
      {
        name: 'cartTotal',
        type: 'number',
        defaultValue: 120,
        description: 'Cart total before discount',
      },
    ],
    rules: [
      {
        name: 'VIP cart discount',
        description: '10% off for VIP carts over $100',
        priority: 10,
        enabled: true,
        conditions: {
          id: 'root',
          type: 'all',
          conditions: [
            {
              id: 'c1',
              fact: 'memberTier',
              operator: 'in',
              value: ['vip', 'platinum'],
            },
            {
              id: 'c2',
              fact: 'cartTotal',
              operator: 'greaterThan',
              value: 100,
            },
          ],
        },
        event: {
          type: 'apply-discount',
          params: { percent: 10 },
        },
      },
    ],
  },
  {
    id: 'region-or-flag',
    name: 'Region or beta flag',
    description: 'Feature flag when region matches or beta is on',
    facts: [
      {
        name: 'region',
        type: 'string',
        defaultValue: 'EU',
        description: 'User region',
      },
      {
        name: 'betaEnabled',
        type: 'boolean',
        defaultValue: false,
        description: 'Beta feature toggle',
      },
    ],
    rules: [
      {
        name: 'Enable feature',
        description: 'Turn on feature for EU or beta users',
        priority: 5,
        enabled: true,
        conditions: {
          id: 'root',
          type: 'any',
          conditions: [
            {
              id: 'c1',
              fact: 'region',
              operator: 'equal',
              value: 'EU',
            },
            {
              id: 'c2',
              fact: 'betaEnabled',
              operator: 'equal',
              value: true,
            },
          ],
        },
        event: {
          type: 'enable-feature',
          params: { feature: 'new-checkout' },
        },
      },
    ],
  },
];

export function materializeTemplate(template: RuleTemplate): {
  facts: FactDefinition[];
  rules: Rule[];
} {
  const facts: FactDefinition[] = template.facts.map((f) => ({
    ...f,
    id: uuidv4(),
  }));

  const rematerialize = (rule: Omit<Rule, 'id'>): Rule => {
    const regenerate = (group: Rule['conditions']): Rule['conditions'] => ({
      ...group,
      id: uuidv4(),
      conditions: group.conditions.map((c) => {
        if ('conditions' in c) return regenerate(c);
        return { ...c, id: uuidv4() };
      }),
    });

    return {
      ...rule,
      id: uuidv4(),
      conditions: regenerate(JSON.parse(JSON.stringify(rule.conditions))),
    };
  };

  return {
    facts,
    rules: template.rules.map(rematerialize),
  };
}
