import React, { useState, useEffect } from 'react';
import { ConditionalRule, ConditionalOperator, parseConditionalRules } from '../utils/conditionalFields';

interface VisualRuleBuilderProps {
  additionalSettings: string;
  onChange: (newSettings: string) => void;
}

export const VisualRuleBuilder: React.FC<VisualRuleBuilderProps> = ({ additionalSettings, onChange }) => {
  const [isTextMode, setIsTextMode] = useState(false);
  
  const [rules, setRules] = useState<ConditionalRule[]>([]);
  const [otherDirectives, setOtherDirectives] = useState<string>('');

  useEffect(() => {
    if (isTextMode) return; // Don't parse while in text mode

    // Extract rules
    const parsedRules = parseConditionalRules(additionalSettings);
    setRules(parsedRules);

    // Extract non-rule lines
    const lines = (additionalSettings || '').split('\n');
    const ruleRegex = /^(show|hide)\s+(?:\[([^\]]+)\]|([a-zA-Z0-9_-]+))\s+if\s+([\s\S]+)$/i;
    
    const other = lines.filter(line => {
      const trimmed = line.trim();
      // Keep blank lines and comments in otherDirectives for now, unless they're embedded between rules
      // Actually, if we filter out matching rules, we keep everything else.
      return !ruleRegex.test(trimmed);
    }).join('\n');
    
    setOtherDirectives(other);
  }, [additionalSettings, isTextMode]);

  const serializeRules = (currentRules: ConditionalRule[], other: string) => {
    const rulesStr = currentRules.map(rule => {
      const conds = rule.conditions.map(c => {
        let opStr = c.operator as string;
        if (opStr === 'not_equals') opStr = 'not equals';
        if (opStr === 'is_not') opStr = 'is not';
        if (opStr === 'not_contains') opStr = 'not contains';
        if (opStr === 'is_empty') opStr = 'is empty';
        if (opStr === 'not_empty') opStr = 'not empty';
        if (opStr === 'greater_than') opStr = 'greater than';
        if (opStr === 'less_than') opStr = 'less than';
        if (opStr === 'greater_than_or_equal') opStr = 'greater than or equal';
        if (opStr === 'less_than_or_equal') opStr = 'less than or equal';
        if (opStr === 'equals_numeric') opStr = 'equals numeric';
        if (opStr === 'not_equals_numeric') opStr = 'not equals numeric';

        const val = c.value ? ` "${c.value}"` : '';
        return `${c.field} ${opStr}${val}`;
      }).join(` ${rule.logicalOperator} `);
      
      return `${rule.action} [${rule.target}] if ${conds}`;
    }).join('\n');

    let combined = other;
    if (rulesStr) {
      if (combined.trim()) combined += '\n\n';
      combined += rulesStr;
    }
    return combined;
  };

  const handleUpdate = (newRules: ConditionalRule[]) => {
    setRules(newRules);
    onChange(serializeRules(newRules, otherDirectives));
  };

  const addRule = () => {
    const newRule: ConditionalRule = {
      id: `rule-${Math.random().toString(36).substring(2,9)}`,
      action: 'show',
      target: '',
      logicalOperator: 'and',
      conditions: [{ field: '', operator: 'equals', value: '' }],
      rawRule: ''
    };
    handleUpdate([...rules, newRule]);
  };

  const updateRule = (index: number, updated: ConditionalRule) => {
    const newRules = [...rules];
    newRules[index] = updated;
    handleUpdate(newRules);
  };

  const removeRule = (index: number) => {
    const newRules = rules.filter((_, i) => i !== index);
    handleUpdate(newRules);
  };

  const addCondition = (ruleIndex: number) => {
    const newRules = [...rules];
    newRules[ruleIndex].conditions.push({ field: '', operator: 'equals', value: '' });
    handleUpdate(newRules);
  };

  const removeCondition = (ruleIndex: number, condIndex: number) => {
    const newRules = [...rules];
    newRules[ruleIndex].conditions.splice(condIndex, 1);
    if (newRules[ruleIndex].conditions.length === 0) {
      newRules.splice(ruleIndex, 1);
    }
    handleUpdate(newRules);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-slate-800">Conditional fields</label>
        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-500 font-medium">Text mode</span>
          <button
            type="button"
            onClick={() => setIsTextMode(!isTextMode)}
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
              isTextMode ? 'bg-blue-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                isTextMode ? 'translate-x-4' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {isTextMode ? (
        <textarea
          value={additionalSettings}
          onChange={(e) => onChange(e.target.value)}
          rows={10}
          className="w-full p-4 font-mono text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none bg-slate-900 text-emerald-400 placeholder:text-slate-500 leading-relaxed"
          placeholder={`# Directives or conditions\nshow [group] if [field] equals "Value"`}
        />
      ) : (
        <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
          {rules.length > 0 ? (
            <div className="flex flex-col">
              {rules.map((rule, ruleIndex) => (
                <div key={rule.id} className="border-b border-slate-200 last:border-0 p-2 sm:p-3 flex flex-col space-y-2">
                  {rule.conditions.map((cond, condIndex) => (
                    <div key={condIndex} className="flex flex-wrap items-center gap-2">
                      {condIndex === 0 ? (
                        <>
                          <select
                            value={rule.action}
                            onChange={e => updateRule(ruleIndex, { ...rule, action: e.target.value as 'show'|'hide' })}
                            className="bg-white border border-slate-300 text-slate-700 text-xs rounded px-2 py-1.5 focus:outline-none focus:border-blue-500 min-w-[70px]"
                          >
                            <option value="show">Show</option>
                            <option value="hide">Hide</option>
                          </select>
                          <input
                            type="text"
                            value={rule.target}
                            onChange={e => updateRule(ruleIndex, { ...rule, target: e.target.value })}
                            placeholder="group-name"
                            className="bg-white border border-slate-300 text-slate-700 text-xs rounded px-2 py-1.5 focus:outline-none focus:border-blue-500 w-32 flex-1 sm:flex-none"
                          />
                          <span className="text-xs text-slate-500 px-1">if</span>
                        </>
                      ) : (
                        <div className="w-full sm:w-auto flex items-center">
                          <span className="text-xs font-semibold text-slate-500 mr-2 uppercase">{rule.logicalOperator}</span>
                        </div>
                      )}

                      <input
                        type="text"
                        value={cond.field}
                        onChange={e => {
                          const newRules = [...rules];
                          newRules[ruleIndex].conditions[condIndex].field = e.target.value;
                          handleUpdate(newRules);
                        }}
                        placeholder="field-name"
                        className="bg-white border border-slate-300 text-slate-700 text-xs rounded px-2 py-1.5 focus:outline-none focus:border-blue-500 w-32 flex-1 sm:flex-none"
                      />
                      <select
                        value={cond.operator}
                        onChange={e => {
                          const newRules = [...rules];
                          newRules[ruleIndex].conditions[condIndex].operator = e.target.value as ConditionalOperator;
                          handleUpdate(newRules);
                        }}
                        className="bg-white border border-slate-300 text-slate-700 text-xs rounded px-2 py-1.5 focus:outline-none focus:border-blue-500 w-28 shrink-0"
                      >
                        <option value="equals">equals</option>
                        <option value="not_equals">not equals</option>
                        <option value="is_empty">is empty</option>
                        <option value="not_empty">not empty</option>
                        <option value="greater_than">greater than</option>
                        <option value="less_than">less than</option>
                        <option value="greater_than_or_equal">greater than or equal</option>
                        <option value="less_than_or_equal">less than or equal</option>
                        <option value="contains">contains</option>
                        <option value="not_contains">not contains</option>
                      </select>
                      <input
                        type="text"
                        value={cond.value}
                        onChange={e => {
                          const newRules = [...rules];
                          newRules[ruleIndex].conditions[condIndex].value = e.target.value;
                          handleUpdate(newRules);
                        }}
                        placeholder="Value"
                        disabled={cond.operator === 'is_empty' || cond.operator === 'not_empty'}
                        className="bg-white border border-slate-300 text-slate-700 text-xs rounded px-2 py-1.5 focus:outline-none focus:border-blue-500 flex-1 min-w-[100px] disabled:bg-slate-100"
                      />

                      <div className="flex items-center gap-1 ml-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => addCondition(ruleIndex)}
                          className="px-2 py-1.5 text-[11px] font-bold text-green-700 bg-green-50 border border-green-200 rounded hover:bg-green-100 transition-colors"
                        >
                          And
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (condIndex === 0 && rule.conditions.length === 1) {
                              removeRule(ruleIndex);
                            } else {
                              removeCondition(ruleIndex, condIndex);
                            }
                          }}
                          className="px-2 py-1.5 text-[11px] font-bold text-slate-500 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100 hover:text-red-600 transition-colors"
                        >
                          remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-slate-400 text-sm">
              No conditional rules defined.
            </div>
          )}

          <div className="p-3 bg-white border-t border-slate-200">
            <button
              type="button"
              onClick={addRule}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold text-green-700 bg-green-50 border border-green-200 rounded hover:bg-green-100 transition-colors"
            >
              <span>+ add new conditional rule</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
