export type ConditionalOperator =
  | 'equals'
  | 'not_equals'
  | 'is'
  | 'is_not'
  | 'equals_numeric'
  | 'not_equals_numeric'
  | 'greater_than'
  | 'greater_than_or_equal'
  | 'less_than'
  | 'less_than_or_equal'
  | 'contains'
  | 'not_contains'
  | 'is_empty'
  | 'not_empty';

export interface ConditionClause {
  field: string;
  operator: ConditionalOperator;
  value: string;
}

export interface ConditionalRule {
  id: string;
  action: 'show' | 'hide';
  target: string; // group or field name without brackets e.g. "group-other", "other-industry"
  conditions: ConditionClause[]; // AND conditions
  logicalOperator: 'and' | 'or';
  rawRule: string;
}

/**
 * Normalizes field or group name by stripping brackets [ ], quotes, leading/trailing whitespace.
 */
export function normalizeIdentifier(name: string): string {
  if (!name) return '';
  return name.trim().replace(/^\[+|\]+$/g, '').replace(/^["']+|["']+$/g, '').trim();
}

/**
 * Parses operator string into normalized ConditionalOperator
 */
export function parseOperator(opStr: string): ConditionalOperator {
  const clean = opStr.toLowerCase().trim().replace(/[-_]/g, ' ');
  
  if (clean === 'equals' || clean === 'is' || clean === '==' || clean === '=') {
    return 'equals';
  }
  if (clean === 'not equals' || clean === 'is not' || clean === '!=' || clean === '<>' || clean === 'does not equal') {
    return 'not_equals';
  }
  if (clean === 'contains' || clean === 'has' || clean === 'includes') {
    return 'contains';
  }
  if (clean === 'not contains' || clean === 'does not contain' || clean === 'not has') {
    return 'not_contains';
  }
  if (clean === 'is empty' || clean === 'empty' || clean === 'is-empty') {
    return 'is_empty';
  }
  if (clean === 'not empty' || clean === 'is not empty' || clean === 'not-empty') {
    return 'not_empty';
  }
  if (clean === '>' || clean === 'greater than' || clean === 'greater than numeric') {
    return 'greater_than';
  }
  if (clean === '>=' || clean === 'greater than or equals' || clean === 'greater than or equal') {
    return 'greater_than_or_equal';
  }
  if (clean === '<' || clean === 'less than' || clean === 'less than numeric') {
    return 'less_than';
  }
  if (clean === '<=' || clean === 'less than or equals' || clean === 'less than or equal') {
    return 'less_than_or_equal';
  }
  return 'equals';
}

/**
 * Parses all conditional rules from Additional Settings string and Form Content
 * Supports:
 * - `show [group-name] if [field-name] equals "value"`
 * - `show group-name if field-name equals "value"`
 * - `show [group-other] if [industries] equals "Other"`
 * - `show [group-other] if [industries] is "Other"`
 * - `show [group-other] if [industries] == "Other"`
 * - `show [group-other] if [industries] not equals "Other"`
 * - `show [group-other] if [industries] contains "Other"`
 * - `show [group-other] if [industries] is empty`
 * - `show [group-other] if [industries] not empty`
 * - `hide [group-name] if ...`
 * - Multi-condition: `show [group-a] if [field1] equals "A" and [field2] equals "B"`
 * - JSON wpcf7cf formats
 */
export function parseConditionalRules(additionalSettings: string, formContent?: string): ConditionalRule[] {
  const rules: ConditionalRule[] = [];
  const textSources: string[] = [];

  if (additionalSettings && additionalSettings.trim()) {
    textSources.push(additionalSettings);
  }
  if (formContent && formContent.trim()) {
    textSources.push(formContent);
  }

  const combined = textSources.join('\n');
  if (!combined.trim()) return [];

  // Check if there is JSON configuration array (e.g. from wpcf7cf options or export)
  const jsonRegex = /\[\s*\{\s*"then_field"[\s\S]*?\}\s*\]/gi;
  let jsonMatch: RegExpExecArray | null;
  while ((jsonMatch = jsonRegex.exec(combined)) !== null) {
    try {
      const parsedArray = JSON.parse(jsonMatch[0]);
      if (Array.isArray(parsedArray)) {
        parsedArray.forEach((item, idx) => {
          if (item && item.then_field) {
            const conds: ConditionClause[] = [];
            if (Array.isArray(item.and_rules)) {
              item.and_rules.forEach((r: any) => {
                if (r.if_field) {
                  conds.push({
                    field: normalizeIdentifier(r.if_field),
                    operator: parseOperator(r.operator || 'equals'),
                    value: String(r.if_value ?? ''),
                  });
                }
              });
            }
            if (conds.length > 0) {
              rules.push({
                id: `rule-json-${idx}-${Math.random().toString(36).substring(2, 6)}`,
                action: (item.action || 'show').toLowerCase() === 'hide' ? 'hide' : 'show',
                target: normalizeIdentifier(item.then_field),
                conditions: conds,
                logicalOperator: 'and',
                rawRule: JSON.stringify(item),
              });
            }
          }
        });
      }
    } catch {
      // Ignore JSON parse errors and continue line-by-line
    }
  }

  // Line-by-line text rule parsing
  const lines = combined.split('\n');
  
  lines.forEach((line, lineIdx) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('#')) return;

    // Pattern: (show|hide) [target] if [field] operator "value" [and/or [field2] operator "val2"...]
    // Also handles unbracketed targets like `show group-tech if industry equals "Technology"`
    const ruleRegex = /^(show|hide)\s+(?:\[([^\]]+)\]|([a-zA-Z0-9_-]+))\s+if\s+([\s\S]+)$/i;
    const match = trimmed.match(ruleRegex);

    if (match) {
      const action = match[1].toLowerCase() as 'show' | 'hide';
      const target = normalizeIdentifier(match[2] || match[3]);
      const conditionsRaw = match[4].trim();

      // Determine logical operator (and / or)
      const isOr = /\s+or\s+/i.test(conditionsRaw);
      const logicalOperator = isOr ? 'or' : 'and';
      const clauseStrings = conditionsRaw.split(isOr ? /\s+or\s+/i : /\s+and\s+/i);

      const conditions: ConditionClause[] = [];

      clauseStrings.forEach(clauseStr => {
        const clauseTrimmed = clauseStr.trim();
        if (!clauseTrimmed) return;

        // Match: [field] operator "value" OR field operator "value" OR [field] is empty / not empty
        // Pattern 1: Empty / Not Empty
        const emptyMatch = clauseTrimmed.match(/^(?:\[([^\]]+)\]|([a-zA-Z0-9_-]+))\s+(is\s+empty|not\s+empty|empty|not-empty|is-empty)$/i);
        if (emptyMatch) {
          const field = normalizeIdentifier(emptyMatch[1] || emptyMatch[2]);
          const op = parseOperator(emptyMatch[3]);
          conditions.push({ field, operator: op, value: '' });
          return;
        }

        // Pattern 2: Standard operator with quoted or unquoted value
        // e.g. [industries] equals "Other", industry equals Technology, [industry] == 'Tech'
        const opValueMatch = clauseTrimmed.match(/^(?:\[([^\]]+)\]|([a-zA-Z0-9_-]+))\s+(equals|not\s+equals|is\s+not|is|contains|not\s+contains|==|!=|<>|>=|<=|>|<)\s*(?:"([^"]*)"|'([^']*)'|(\S+))?$/i);
        if (opValueMatch) {
          const field = normalizeIdentifier(opValueMatch[1] || opValueMatch[2]);
          const op = parseOperator(opValueMatch[3]);
          const val = opValueMatch[4] ?? opValueMatch[5] ?? opValueMatch[6] ?? '';
          conditions.push({ field, operator: op, value: val });
          return;
        }

        // Pattern 3: Simple equality shorthand like `[industries] "Technology"` or `industries:Technology`
        const shortMatch = clauseTrimmed.match(/^(?:\[([^\]]+)\]|([a-zA-Z0-9_-]+))\s*[:=]\s*(?:"([^"]*)"|'([^']*)'|(\S+))$/i);
        if (shortMatch) {
          const field = normalizeIdentifier(shortMatch[1] || shortMatch[2]);
          const val = shortMatch[3] ?? shortMatch[4] ?? shortMatch[5] ?? '';
          conditions.push({ field, operator: 'equals', value: val });
          return;
        }
      });

      if (target && conditions.length > 0) {
        rules.push({
          id: `rule-${lineIdx}-${Math.random().toString(36).substring(2, 6)}`,
          action,
          target,
          conditions,
          logicalOperator,
          rawRule: trimmed,
        });
      }
    }
  });

  return rules;
}

/**
 * Evaluates whether a single condition clause is satisfied against the current form data.
 */
export function evaluateConditionClause(clause: ConditionClause, formData: Record<string, any>): boolean {
  const rawValue = formData[clause.field];
  const expectedValue = clause.value;

  // Helper to normalize values for string comparisons
  const normalize = (v: any): string => {
    if (v === undefined || v === null) return '';
    return String(v).trim().toLowerCase();
  };

  const strExpected = normalize(expectedValue);

  switch (clause.operator) {
    case 'is_empty': {
      if (rawValue === undefined || rawValue === null || rawValue === false) return true;
      if (typeof rawValue === 'string') return rawValue.trim() === '';
      if (Array.isArray(rawValue)) return rawValue.length === 0;
      return false;
    }

    case 'not_empty': {
      if (rawValue === undefined || rawValue === null || rawValue === false) return false;
      if (typeof rawValue === 'string') return rawValue.trim() !== '';
      if (Array.isArray(rawValue)) return rawValue.length > 0;
      return true;
    }

    case 'equals':
    case 'is': {
      if (rawValue === undefined || rawValue === null) {
        return strExpected === '';
      }
      if (Array.isArray(rawValue)) {
        // For checkboxes or multi-select, check if expectedValue is one of the chosen items
        return rawValue.some(item => normalize(item) === strExpected);
      }
      if (typeof rawValue === 'boolean') {
        if (strExpected === 'true' || strExpected === '1' || strExpected === 'yes' || strExpected === 'on') {
          return rawValue === true;
        }
        if (strExpected === 'false' || strExpected === '0' || strExpected === 'no' || strExpected === 'off') {
          return rawValue === false;
        }
      }
      return normalize(rawValue) === strExpected;
    }

    case 'not_equals':
    case 'is_not': {
      if (rawValue === undefined || rawValue === null) {
        return strExpected !== '';
      }
      if (Array.isArray(rawValue)) {
        return !rawValue.some(item => normalize(item) === strExpected);
      }
      return normalize(rawValue) !== strExpected;
    }

    case 'contains': {
      if (rawValue === undefined || rawValue === null) return false;
      if (Array.isArray(rawValue)) {
        return rawValue.some(item => normalize(item).includes(strExpected));
      }
      return normalize(rawValue).includes(strExpected);
    }

    case 'not_contains': {
      if (rawValue === undefined || rawValue === null) return true;
      if (Array.isArray(rawValue)) {
        return !rawValue.some(item => normalize(item).includes(strExpected));
      }
      return !normalize(rawValue).includes(strExpected);
    }

    case 'greater_than': {
      const numVal = parseFloat(rawValue);
      const numExp = parseFloat(expectedValue);
      return !isNaN(numVal) && !isNaN(numExp) && numVal > numExp;
    }

    case 'greater_than_or_equal': {
      const numVal = parseFloat(rawValue);
      const numExp = parseFloat(expectedValue);
      return !isNaN(numVal) && !isNaN(numExp) && numVal >= numExp;
    }

    case 'less_than': {
      const numVal = parseFloat(rawValue);
      const numExp = parseFloat(expectedValue);
      return !isNaN(numVal) && !isNaN(numExp) && numVal < numExp;
    }

    case 'less_than_or_equal': {
      const numVal = parseFloat(rawValue);
      const numExp = parseFloat(expectedValue);
      return !isNaN(numVal) && !isNaN(numExp) && numVal <= numExp;
    }

    default:
      return normalize(rawValue) === strExpected;
  }
}

/**
 * Checks if a specific target (group name or field name) should be visible given all parsed rules and form data.
 */
export function isTargetVisible(
  targetIdentifiers: string[], // e.g. ['group-other', 'other-industry']
  allRules: ConditionalRule[],
  formData: Record<string, any>
): boolean {
  // Find all rules affecting any of targetIdentifiers
  const targetNorms = targetIdentifiers.map(t => normalizeIdentifier(t).toLowerCase());
  const applicableRules = allRules.filter(r => targetNorms.includes(r.target.toLowerCase()));

  if (applicableRules.length === 0) {
    // If no conditional rules target this element, it is visible by default
    return true;
  }

  const showRules = applicableRules.filter(r => r.action === 'show');
  const hideRules = applicableRules.filter(r => r.action === 'hide');

  // Evaluate rule matches
  const isRuleSatisfied = (rule: ConditionalRule): boolean => {
    if (rule.conditions.length === 0) return true;
    if (rule.logicalOperator === 'or') {
      return rule.conditions.some(clause => evaluateConditionClause(clause, formData));
    }
    // 'and'
    return rule.conditions.every(clause => evaluateConditionClause(clause, formData));
  };

  // If there are 'show' rules:
  // Default is HIDDEN unless at least one show rule evaluates to TRUE
  if (showRules.length > 0) {
    const anyShowMatches = showRules.some(isRuleSatisfied);
    if (!anyShowMatches) {
      return false; // remains hidden
    }
  }

  // If there are 'hide' rules:
  // If any hide rule evaluates to TRUE, hide it
  if (hideRules.length > 0) {
    const anyHideMatches = hideRules.some(isRuleSatisfied);
    if (anyHideMatches) {
      return false; // explicitly hidden
    }
  }

  return true;
}
