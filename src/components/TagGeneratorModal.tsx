import { useState } from 'react';
import { TagType } from '../types';
import { buildTagString } from '../utils/parser';
import { X, Check, Copy, Sparkles } from 'lucide-react';

interface TagGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  tagType: TagType;
  onInsertTag: (tagString: string) => void;
}

export const TagGeneratorModal: React.FC<TagGeneratorModalProps> = ({
  isOpen,
  onClose,
  tagType,
  onInsertTag,
}) => {
  const [isRequired, setIsRequired] = useState(false);
  const [name, setName] = useState(`field-${Math.random().toString(36).substring(2, 6)}`);
  const [defaultValue, setDefaultValue] = useState('');
  const [useAsPlaceholder, setUseAsPlaceholder] = useState(true);
  const [idAttr, setIdAttr] = useState('');
  const [classes, setClasses] = useState('');
  const [min, setMin] = useState<string>('');
  const [max, setMax] = useState<string>('');
  const [step, setStep] = useState<string>('');
  const [cols, setCols] = useState('40');
  const [rows, setRows] = useState('5');
  const [optionsText, setOptionsText] = useState('Option 1\nOption 2\nOption 3');
  const [includeBlank, setIncludeBlank] = useState(true);
  const [isExclusive, setIsExclusive] = useState(false);
  const [filetypes, setFiletypes] = useState('pdf|docx|png|jpg');
  const [fileLimit, setFileLimit] = useState('5mb');
  const [quizText, setQuizText] = useState('What is 2 + 2?|4\nCapital of France?|Paris');
  const [acceptanceText, setAcceptanceText] = useState('I agree to the privacy terms and conditions.');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Compute tag code
  const optionsList = optionsText
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean);

  const quizPairs = quizText
    .split('\n')
    .map(line => {
      const [q, a] = line.split('|');
      return { question: (q || '').trim(), answer: (a || '').trim() };
    })
    .filter(p => p.question && p.answer);

  const generatedTag = buildTagString(tagType, isRequired, name, {
    placeholder: useAsPlaceholder && defaultValue ? defaultValue : undefined,
    defaultValue: !useAsPlaceholder && defaultValue ? defaultValue : undefined,
    classes,
    idAttr,
    values: optionsList,
    min: min !== '' ? min : undefined,
    max: max !== '' ? max : undefined,
    step: step !== '' ? Number(step) : undefined,
    cols: cols ? Number(cols) : undefined,
    rows: rows ? Number(rows) : undefined,
    filetypes: filetypes || undefined,
    limit: fileLimit || undefined,
    exclusive: isExclusive,
    includeBlank: includeBlank,
    quizPairs,
    acceptanceText: acceptanceText,
  });

  const mailTag = tagType !== 'submit' ? `[${name}]` : '';

  const handleCopyTag = () => {
    navigator.clipboard.writeText(generatedTag);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInsert = () => {
    onInsertTag(generatedTag);
    onClose();
  };

  const getTagTitle = (type: TagType): string => {
    switch (type) {
      case 'text': return 'Text field';
      case 'email': return 'Email field';
      case 'url': return 'URL field';
      case 'tel': return 'Telephone field';
      case 'number': return 'Number field';
      case 'date': return 'Date field';
      case 'textarea': return 'Text area';
      case 'select': return 'Drop-down menu';
      case 'checkbox': return 'Checkboxes';
      case 'radio': return 'Radio buttons';
      case 'acceptance': return 'Acceptance checkbox';
      case 'quiz': return 'Quiz field';
      case 'file': return 'File upload field';
      case 'submit': return 'Submit button';
      case 'group': return 'Conditional Group container';
      default: return 'Form-tag generator';
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="w-3 h-3 rounded-full bg-blue-500"></span>
            <h3 className="font-semibold text-slate-800 text-lg">
              Form-tag Generator: <span className="text-blue-600 font-bold">{getTagTitle(tagType)}</span>
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 rounded-lg p-1 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Field Type (Required checkbox) */}
          {tagType !== 'submit' && tagType !== 'radio' && (
            <div className="flex items-center space-x-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <label className="text-sm font-medium text-slate-700 w-28">Field type</label>
              <label className="inline-flex items-center text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRequired}
                  onChange={(e) => setIsRequired(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 mr-2"
                />
                Required field (<code className="text-xs bg-slate-200 px-1 py-0.5 rounded font-mono">*{tagType}</code>)
              </label>
            </div>
          )}

          {/* Name attribute */}
          {tagType !== 'submit' && (
            <div className="flex flex-col sm:flex-row sm:items-center space-y-1 sm:space-y-0 sm:space-x-3">
              <label className="text-sm font-medium text-slate-700 w-28">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
                placeholder="field-name"
                className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
          )}

          {/* Default Value / Placeholder */}
          {(tagType === 'text' || tagType === 'email' || tagType === 'url' || tagType === 'tel' || tagType === 'textarea' || tagType === 'submit') && (
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center space-y-1 sm:space-y-0 sm:space-x-3">
                <label className="text-sm font-medium text-slate-700 w-28">
                  {tagType === 'submit' ? 'Label' : 'Default value'}
                </label>
                <input
                  type="text"
                  value={defaultValue}
                  onChange={(e) => setDefaultValue(e.target.value)}
                  placeholder={tagType === 'submit' ? 'Send' : 'e.g. John Doe'}
                  className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              {tagType !== 'submit' && (
                <div className="ml-0 sm:ml-31">
                  <label className="inline-flex items-center text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useAsPlaceholder}
                      onChange={(e) => setUseAsPlaceholder(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 mr-2"
                    />
                    Use this text as the placeholder of the field
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Number / Date Specific Controls */}
          {(tagType === 'number' || tagType === 'date') && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Range Min</label>
                <input
                  type={tagType === 'date' ? 'date' : 'number'}
                  value={min}
                  onChange={(e) => setMin(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-sm"
                  placeholder="Min value"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Range Max</label>
                <input
                  type={tagType === 'date' ? 'date' : 'number'}
                  value={max}
                  onChange={(e) => setMax(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-sm"
                  placeholder="Max value"
                />
              </div>
              {tagType === 'number' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Step</label>
                  <input
                    type="number"
                    value={step}
                    onChange={(e) => setStep(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-sm"
                    placeholder="1"
                  />
                </div>
              )}
            </div>
          )}

          {/* Textarea Dimensions */}
          {tagType === 'textarea' && (
            <div className="flex items-center space-x-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <label className="text-sm font-medium text-slate-700 w-28">Dimensions</label>
              <div className="flex items-center space-x-2 text-sm text-slate-600">
                <span>Cols:</span>
                <input
                  type="number"
                  value={cols}
                  onChange={(e) => setCols(e.target.value)}
                  className="w-16 px-2 py-1 border border-slate-300 rounded text-sm text-center"
                />
                <span>Rows:</span>
                <input
                  type="number"
                  value={rows}
                  onChange={(e) => setRows(e.target.value)}
                  className="w-16 px-2 py-1 border border-slate-300 rounded text-sm text-center"
                />
              </div>
            </div>
          )}

          {/* Select / Checkbox / Radio Options */}
          {(tagType === 'select' || tagType === 'checkbox' || tagType === 'radio') && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Options (One option per line)
              </label>
              <textarea
                value={optionsText}
                onChange={(e) => setOptionsText(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Option 1&#10;Option 2&#10;Option 3"
              />
              <div className="flex flex-wrap gap-4 pt-1">
                {tagType === 'select' && (
                  <label className="inline-flex items-center text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeBlank}
                      onChange={(e) => setIncludeBlank(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 mr-2"
                    />
                    Insert a blank item as the first option
                  </label>
                )}
                {tagType === 'checkbox' && (
                  <label className="inline-flex items-center text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isExclusive}
                      onChange={(e) => setIsExclusive(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 mr-2"
                    />
                    Make checkboxes exclusive (acts like radio buttons)
                  </label>
                )}
              </div>
            </div>
          )}

          {/* Acceptance specific */}
          {tagType === 'acceptance' && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Condition Text (Terms & Agreement)
              </label>
              <textarea
                value={acceptanceText}
                onChange={(e) => setAcceptanceText(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {/* Quiz specific */}
          {tagType === 'quiz' && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Questions and Answers (Format: Question|Answer, one per line)
              </label>
              <textarea
                value={quizText}
                onChange={(e) => setQuizText(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {/* File specific */}
          {tagType === 'file' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">File size limit</label>
                <input
                  type="text"
                  value={fileLimit}
                  onChange={(e) => setFileLimit(e.target.value)}
                  placeholder="e.g. 5mb, 1048576"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Acceptable file types</label>
                <input
                  type="text"
                  value={filetypes}
                  onChange={(e) => setFiletypes(e.target.value)}
                  placeholder="e.g. pdf|docx|png|jpg"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm font-mono"
                />
              </div>
            </div>
          )}

          {/* ID and Class attributes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Id attribute</label>
              <input
                type="text"
                value={idAttr}
                onChange={(e) => setIdAttr(e.target.value)}
                placeholder="my-custom-id"
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Class attribute</label>
              <input
                type="text"
                value={classes}
                onChange={(e) => setClasses(e.target.value)}
                placeholder="form-control special-input"
                className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm font-mono"
              />
            </div>
          </div>

          {/* Tag Output Preview */}
          <div className="bg-slate-900 rounded-lg p-4 text-slate-100 space-y-2 mt-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold uppercase tracking-wider text-blue-400">Generated Form-tag</span>
              <button
                onClick={handleCopyTag}
                className="inline-flex items-center space-x-1 text-slate-300 hover:text-white transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="font-mono text-sm text-emerald-400 break-all bg-slate-950 p-2.5 rounded border border-slate-800 select-all">
              {generatedTag}
            </div>

            {mailTag && (
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <span>To use value in Mail template:</span>
                <code className="bg-slate-800 text-blue-300 px-2 py-0.5 rounded font-mono select-all">
                  {mailTag}
                </code>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={handleInsert}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm inline-flex items-center space-x-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>Insert Tag</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
