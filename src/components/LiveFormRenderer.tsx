import { useState, useRef, useEffect, useId, useMemo } from 'react';
import { ContactForm, FormSubmission, ParsedTag } from '../types';
import { extractAllFormTags, parseFormTemplateToBlocks, extractFormStylesAndScripts, FormLayoutBlock } from '../utils/parser';
import { simulateMailDispatch } from '../utils/mailSimulator';
import { parseConditionalRules, isTargetVisible } from '../utils/conditionalFields';
import parse, { DOMNode, Element, domToReact } from 'html-react-parser';
import { parseSingleTag } from '../utils/parser';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Mail,

  Send,

  UploadCloud,
  FileText,
  X,
  ChevronDown,
  ShieldCheck,
  Code,
  Activity,
  Check,
  Sliders
} from 'lucide-react';

interface LiveFormRendererProps {
  form: ContactForm;
  onSubmissionCreated: (submission: FormSubmission) => void;
  className?: string;
  showShortcodeHeader?: boolean;
  onFormUpdate?: (form: ContactForm) => void;
}

interface DispatchedEventLog {
  id: string;
  eventName: string;
  timestamp: string;
  status: string;
  detail: any;
}

export const LiveFormRenderer: React.FC<LiveFormRendererProps> = ({
  form,
  onSubmissionCreated,
  className = '',
  showShortcodeHeader = true,
  onFormUpdate,
}) => {
  const formIdPrefix = useId();
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'preview' | 'css' | 'js' | 'rules'>('preview');
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'validation_failed' | 'mail_failed' | 'submitting'>('idle');
  const [responseMessage, setResponseMessage] = useState<string>('');
  const [lastSubmission, setLastSubmission] = useState<FormSubmission | null>(null);
  const [showMailModal, setShowMailModal] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, File>>({});
  const [quizQuestions, setQuizQuestions] = useState<Record<string, { question: string; answer: string }>>({});
  const [isDragOver, setIsDragOver] = useState<string | null>(null);
  const [eventLogs, setEventLogs] = useState<DispatchedEventLog[]>([]);
  const [showEventDrawer] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const parsedTags = extractAllFormTags(form.formContent);
  const layoutBlocks = parseFormTemplateToBlocks(form.formContent);
  const { styles: embeddedStyles, scripts: embeddedScripts } = extractFormStylesAndScripts(form.formContent);

  // Parse conditional logic rules from Additional Settings and inline directives
  const conditionalRules = useMemo(() => {
    return parseConditionalRules(form.additionalSettings || '', form.formContent || '');
  }, [form.additionalSettings, form.formContent]);

  // Determine if a specific block should be visible based on active conditional rules
  const isBlockVisible = (block: FormLayoutBlock): boolean => {
    const targetsToCheck: string[] = [];
    if (block.groupName) {
      targetsToCheck.push(block.groupName);
    }
    if (block.tag?.name) {
      targetsToCheck.push(block.tag.name);
    }
    if (block.id) {
      targetsToCheck.push(block.id);
    }
    return isTargetVisible(targetsToCheck, conditionalRules, formData);
  };

  // Determine if a named form field is currently visible and active
  const isFieldActiveAndVisible = (tagName: string, blockList: FormLayoutBlock[]): boolean => {
    for (const block of blockList) {
      if (block.type === 'group') {
        const isGrpVis = isTargetVisible([block.groupName || ''], conditionalRules, formData);
        const insideThisGroup = block.groupBlocks?.some((b) => b.tag?.name === tagName);
        if (insideThisGroup) {
          if (!isGrpVis) return false;
          const childBlock = block.groupBlocks?.find((b) => b.tag?.name === tagName);
          if (childBlock) {
            return isBlockVisible(childBlock);
          }
        }
      } else if (block.tag?.name === tagName) {
        return isBlockVisible(block);
      }
    }
    return true;
  };

  // Initialize quiz questions
  useEffect(() => {
    const qMap: Record<string, { question: string; answer: string }> = {};
    parsedTags.forEach((tag) => {
      if (tag.type === 'quiz' && tag.quizPairs && tag.quizPairs.length > 0) {
        qMap[tag.name] = tag.quizPairs[0];
      }
    });
    setQuizQuestions(qMap);
  }, [form.formContent]);

  // Execute embedded scripts safely in client context
  useEffect(() => {
    if (!embeddedScripts || embeddedScripts.length === 0) return;

    embeddedScripts.forEach((scriptCode) => {
      try {
        const scriptFn = new Function('document', 'window', 'form', scriptCode);
        scriptFn(document, window, form);
      } catch (err) {
        console.warn('[CF7 Live Preview] Error evaluating custom script:', err);
      }
    });
  }, [embeddedScripts, form.id]);

  // Helper to dispatch standard Contact Form 7 DOM CustomEvents
  const dispatchWpcf7Event = (
    eventName: 'wpcf7submit' | 'wpcf7mailsent' | 'wpcf7invalid' | 'wpcf7spam' | 'wpcf7mailfailed',
    status: string,
    extraDetail: Record<string, any> = {}
  ) => {
    const inputEntries = Object.entries(formData).map(([name, value]) => ({
      name,
      value: String(value ?? ''),
    }));

    const detail = {
      contactFormId: form.shortcodeId || form.id,
      pluginVersion: '6.2.0',
      contactFormLocale: 'en_US',
      status,
      inputs: inputEntries,
      formData: { ...formData },
      ...extraDetail,
    };

    const newLog: DispatchedEventLog = {
      id: 'evt-' + Math.random().toString(36).substring(2, 9),
      eventName,
      timestamp: new Date().toLocaleTimeString(),
      status,
      detail,
    };

    setEventLogs((prev) => [newLog, ...prev.slice(0, 19)]);

    try {
      const customEvt = new CustomEvent(eventName, {
        bubbles: true,
        cancelable: true,
        detail,
      });

      document.dispatchEvent(customEvt);
      if (formRef.current) {
        formRef.current.dispatchEvent(customEvt);
      }
    } catch (e) {
      console.warn('[CF7 Live Preview] Failed dispatching DOM event:', e);
    }
  };

  const handleInputChange = (name: string, value: any) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleCheckboxChange = (name: string, optionValue: string, isExclusive?: boolean) => {
    const current = formData[name] || [];
    let next: string[];

    if (isExclusive) {
      next = current.includes(optionValue) ? [] : [optionValue];
    } else {
      if (Array.isArray(current)) {
        next = current.includes(optionValue)
          ? current.filter((v: string) => v !== optionValue)
          : [...current, optionValue];
      } else {
        next = [optionValue];
      }
    }
    handleInputChange(name, next);
  };

  const handleFileChange = (name: string, file: File | null) => {
    if (file) {
      setUploadedFiles((prev) => ({ ...prev, [name]: file }));
      handleInputChange(name, file.name);
    } else {
      setUploadedFiles((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
      handleInputChange(name, '');
    }
  };

  // @ts-ignore
  // Populate form with realistic, context-aware sample data for instant testing
  const handleAutoFill = () => {
    const filled: Record<string, any> = {};
    const errs: Record<string, string> = {};

    parsedTags.forEach((tag) => {
      if (tag.type === 'submit') return;

      const lowerName = tag.name.toLowerCase();

      if (tag.type === 'email' || lowerName.includes('email')) {
        filled[tag.name] = 'alex.morgan@example.com';
      } else if (tag.type === 'tel' || lowerName.includes('phone') || lowerName.includes('tel')) {
        filled[tag.name] = '+1 (555) 382-9104';
      } else if (tag.type === 'url' || lowerName.includes('url') || lowerName.includes('website') || lowerName.includes('portfolio')) {
        filled[tag.name] = 'https://github.com/alexmorgan';
      } else if (tag.type === 'number') {
        filled[tag.name] = tag.min !== undefined ? Number(tag.min) + 3 : 5;
      } else if (tag.type === 'date') {
        filled[tag.name] = new Date().toISOString().substring(0, 10);
      } else if (tag.type === 'textarea') {
        filled[tag.name] = 'I am reaching out regarding your project inquiry. Looking forward to discussing how we can collaborate effectively!';
      } else if (tag.type === 'select') {
        const options = tag.values.length > 0 ? tag.values : tag.options;
        if (options.length > 0) {
          filled[tag.name] = options[0];
        }
      } else if (tag.type === 'radio') {
        const options = tag.values.length > 0 ? tag.values : tag.options;
        if (options.length > 0) {
          filled[tag.name] = options[Math.min(1, options.length - 1)];
        }
      } else if (tag.type === 'checkbox') {
        const options = tag.values.length > 0 ? tag.values : tag.options;
        if (options.length > 0) {
          filled[tag.name] = [options[0]];
        }
      } else if (tag.type === 'acceptance') {
        filled[tag.name] = true;
      } else if (tag.type === 'quiz') {
        const currentPair = quizQuestions[tag.name] || (tag.quizPairs && tag.quizPairs[0]);
        if (currentPair) {
          filled[tag.name] = currentPair.answer;
        }
      } else if (tag.type === 'file') {
        const dummyFile = new File(['Sample test document content'], 'resume_alex_morgan.pdf', {
          type: 'application/pdf',
        });
        setUploadedFiles((prev) => ({ ...prev, [tag.name]: dummyFile }));
        filled[tag.name] = dummyFile.name;
      } else {
        if (lowerName.includes('name') || lowerName.includes('author')) {
          filled[tag.name] = 'Alex Morgan';
        } else if (lowerName.includes('subject') || lowerName.includes('topic')) {
          filled[tag.name] = 'Product Demo & Integration Inquiry';
        } else if (lowerName.includes('company') || lowerName.includes('org')) {
          filled[tag.name] = 'Acme Technologies Inc.';
        } else if (lowerName.includes('city') || lowerName.includes('location')) {
          filled[tag.name] = 'San Francisco, CA';
        } else {
          filled[tag.name] = tag.defaultValue || 'Sample Input Value';
        }
      }
    });

    setFormData(filled);
    setFieldErrors(errs);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    parsedTags.forEach((tag) => {
      // If field is hidden by conditional logic rules, skip validation completely
      if (!isFieldActiveAndVisible(tag.name, layoutBlocks)) {
        return;
      }

      const val = formData[tag.name];

      // Required validation
      if (tag.isRequired) {
        if (val === undefined || val === null || val === '') {
          errors[tag.name] = form.messages.invalidRequired || 'This field is required.';
          return;
        }
        if (Array.isArray(val) && val.length === 0) {
          errors[tag.name] = form.messages.invalidRequired || 'This field is required.';
          return;
        }
      }

      if (!val) return;

      // Email format
      if (tag.type === 'email' && typeof val === 'string') {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(val)) {
          errors[tag.name] = 'Please enter a valid email address.';
        }
      }

      // URL format
      if (tag.type === 'url' && typeof val === 'string') {
        if (!val.startsWith('http://') && !val.startsWith('https://')) {
          errors[tag.name] = 'Please enter a valid URL including http:// or https://.';
        }
      }

      // Number range
      if (tag.type === 'number' && typeof val === 'number') {
        if (tag.min !== undefined && val < Number(tag.min)) {
          errors[tag.name] = form.messages.numberTooSmall || `Number must be at least ${tag.min}.`;
        }
        if (tag.max !== undefined && val > Number(tag.max)) {
          errors[tag.name] = form.messages.numberTooLarge || `Number must be at most ${tag.max}.`;
        }
      }

      // Quiz check
      if (tag.type === 'quiz') {
        const currentPair = quizQuestions[tag.name] || (tag.quizPairs && tag.quizPairs[0]);
        if (currentPair) {
          const cleanAnswer = String(val).trim().toLowerCase();
          const expected = currentPair.answer.trim().toLowerCase();
          if (cleanAnswer !== expected) {
            errors[tag.name] = form.messages.quizAnswerWrong || 'The answer to the quiz is incorrect.';
          }
        }
      }

      // Acceptance check
      if (tag.type === 'acceptance' && !val) {
        errors[tag.name] = form.messages.acceptanceMissing || 'You must accept the terms before submitting.';
      }

      // File validation
      if (tag.type === 'file' && uploadedFiles[tag.name]) {
        const file = uploadedFiles[tag.name];
        if (tag.limitBytes && file.size > tag.limitBytes) {
          errors[tag.name] = form.messages.uploadFileTooLarge || `File exceeds maximum allowed size.`;
        }
        if (tag.filetypes && tag.filetypes.length > 0) {
          const ext = file.name.split('.').pop()?.toLowerCase() || '';
          if (!tag.filetypes.includes(ext)) {
            errors[tag.name] = form.messages.uploadFileTypeError || `File type .${ext} is not supported.`;
          }
        }
      }
    });

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitStatus('submitting');

    // 1. Dispatch wpcf7submit event
    dispatchWpcf7Event('wpcf7submit', 'submitting');

    const isValid = validateForm();
    if (!isValid) {
      setSubmitStatus('validation_failed');
      const validationMsg = form.messages.validationError || 'One or more fields have an error. Please check and try again.';
      setResponseMessage(validationMsg);

      // Dispatch wpcf7invalid event
      dispatchWpcf7Event('wpcf7invalid', 'validation_failed', {
        message: validationMsg,
        fieldErrors,
      });

      // Smooth scroll to first error
      const firstErrorKey = Object.keys(fieldErrors)[0];
      if (firstErrorKey) {
        const el = document.getElementById(`${formIdPrefix}-${firstErrorKey}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    setIsSubmitting(true);

    // Simulate network delay for authentic WordPress AJAX feel
    await new Promise((resolve) => setTimeout(resolve, 600));

    try {
      const fileList = Object.entries(uploadedFiles).map(([_, f]) => ({
        name: f.name,
        size: f.size,
        type: f.type,
      }));

      const submission = simulateMailDispatch(form, formData, fileList);

      setLastSubmission(submission);
      onSubmissionCreated(submission);
      setSubmitStatus('success');
      const successMsg = form.messages.mailSentOk || 'Thank you for your message. It has been sent.';
      setResponseMessage(successMsg);

      // Dispatch wpcf7mailsent event
      dispatchWpcf7Event('wpcf7mailsent', 'mail_sent', {
        message: successMsg,
        submissionId: submission.id,
        generatedMail: submission.generatedMail,
      });

      // Check legacy on_sent_ok in additionalSettings
      if (form.additionalSettings) {
        const lines = form.additionalSettings.split('\n');
        lines.forEach((line) => {
          const match = line.match(/^on_sent_ok:\s*"(.*)"\s*$/i);
          if (match && match[1]) {
            try {
              const legacyFn = new Function('form', 'submission', match[1]);
              legacyFn(form, submission);
            } catch (err) {
              console.warn('[CF7 Live Preview] Error executing legacy on_sent_ok directive:', err);
            }
          }
        });
      }
    } catch {
      setSubmitStatus('mail_failed');
      const failedMsg = form.messages.mailSentNg || 'There was an error trying to send your message. Please try again later.';
      setResponseMessage(failedMsg);

      // Dispatch wpcf7mailfailed event
      dispatchWpcf7Event('wpcf7mailfailed', 'mail_failed', {
        message: failedMsg,
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  // @ts-ignore

  const handleReset = () => {
    setFormData({});
    setFieldErrors({});
    setUploadedFiles({});
    setSubmitStatus('idle');
    setResponseMessage('');
    setLastSubmission(null);
  };

  // Render individual form control element with WordPress CF7 standard classes & markup
  const renderTagControl = (tag: ParsedTag, labelText?: string) => {
    const errorMsg = fieldErrors[tag.name];
    const value = formData[tag.name] ?? '';
    const inputId = `${formIdPrefix}-${tag.name}`;
    const baseInputClasses = `wpcf7-form-control wpcf7-${tag.type} ${
      tag.isRequired ? 'wpcf7-validates-as-required' : ''
    } w-full px-3.5 py-2.5 bg-white border text-sm text-slate-900 rounded-lg shadow-2xs placeholder:text-slate-400 focus:outline-none transition-all duration-150 ${
      errorMsg
        ? 'border-red-500 focus:ring-2 focus:ring-red-500/20 focus:border-red-500 bg-red-50/20'
        : 'border-slate-300 hover:border-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20'
    } ${tag.classes.join(' ')}`;

    switch (tag.type) {
      case 'text':
      case 'email':
      case 'url':
      case 'tel':
      case 'number':
      case 'date': {
        const inputType =
          tag.type === 'url' ? 'url' : tag.type === 'tel' ? 'tel' : tag.type === 'number' ? 'number' : tag.type === 'date' ? 'date' : tag.type === 'email' ? 'email' : 'text';

        return (
          <div className="space-y-1.5">
            {labelText && (
              <label htmlFor={inputId} className="block text-sm font-semibold text-slate-800 tracking-tight">
                {labelText}
                {tag.isRequired && (
                  <span className="text-red-500 font-bold ml-1" title="Required">
                    *
                  </span>
                )}
              </label>
            )}
            <span className="wpcf7-form-control-wrap block relative" data-name={tag.name}>
              <input
                id={inputId}
                type={inputType}
                name={tag.name}
                value={value}
                onChange={(e) => handleInputChange(tag.name, e.target.value)}
                placeholder={tag.placeholder || (tag.isRequired ? 'Required' : '')}
                min={tag.min}
                max={tag.max}
                step={tag.step}
                className={baseInputClasses}
              />
            </span>
            {errorMsg && (
              <span className="wpcf7-not-valid-tip mt-1 text-xs text-red-600 font-medium flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500" />
                <span>{errorMsg}</span>
              </span>
            )}
          </div>
        );
      }

      case 'textarea':
        return (
          <div className="space-y-1.5">
            {labelText && (
              <label htmlFor={inputId} className="block text-sm font-semibold text-slate-800 tracking-tight">
                {labelText}
                {tag.isRequired && (
                  <span className="text-red-500 font-bold ml-1" title="Required">
                    *
                  </span>
                )}
              </label>
            )}
            <span className="wpcf7-form-control-wrap block" data-name={tag.name}>
              <textarea
                id={inputId}
                name={tag.name}
                value={value}
                onChange={(e) => handleInputChange(tag.name, e.target.value)}
                rows={tag.rows || 4}
                cols={tag.cols}
                placeholder={tag.placeholder || 'Type your message...'}
                className={`${baseInputClasses} resize-y leading-relaxed`}
              />
            </span>
            {errorMsg && (
              <span className="wpcf7-not-valid-tip mt-1 text-xs text-red-600 font-medium flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500" />
                <span>{errorMsg}</span>
              </span>
            )}
          </div>
        );

      case 'select': {
        const options = tag.values.length > 0 ? tag.values : tag.options;
        return (
          <div className="space-y-1.5">
            {labelText && (
              <label htmlFor={inputId} className="block text-sm font-semibold text-slate-800 tracking-tight">
                {labelText}
                {tag.isRequired && (
                  <span className="text-red-500 font-bold ml-1" title="Required">
                    *
                  </span>
                )}
              </label>
            )}
            <span className="wpcf7-form-control-wrap block relative" data-name={tag.name}>
              <select
                id={inputId}
                name={tag.name}
                value={value}
                onChange={(e) => handleInputChange(tag.name, e.target.value)}
                className={`${baseInputClasses} pr-10 appearance-none cursor-pointer`}
              >
                <option value="">— Select an option —</option>
                {options.map((opt, i) => (
                  <option key={i} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </span>
            {errorMsg && (
              <span className="wpcf7-not-valid-tip mt-1 text-xs text-red-600 font-medium flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500" />
                <span>{errorMsg}</span>
              </span>
            )}
          </div>
        );
      }

      case 'checkbox': {
        const options = tag.values.length > 0 ? tag.values : tag.options;
        const currentVals = Array.isArray(value) ? value : value ? [value] : [];
        return (
          <div className="space-y-2">
            {labelText && (
              <div className="block text-sm font-semibold text-slate-800 tracking-tight">
                {labelText}
                {tag.isRequired && (
                  <span className="text-red-500 font-bold ml-1" title="Required">
                    *
                  </span>
                )}
              </div>
            )}
            <span className="wpcf7-form-control-wrap block" data-name={tag.name}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                {options.map((opt, i) => {
                  const isChecked = currentVals.includes(opt);
                  return (
                    <label
                      key={i}
                      className={`wpcf7-list-item flex items-center space-x-3 px-3.5 py-2.5 rounded-lg border transition-all cursor-pointer select-none ${
                        isChecked
                          ? 'bg-blue-50/70 border-blue-300 text-blue-900 font-medium shadow-2xs'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50/50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        name={tag.name}
                        value={opt}
                        checked={isChecked}
                        onChange={() => handleCheckboxChange(tag.name, opt, tag.isExclusive)}
                        className="wpcf7-form-control wpcf7-checkbox w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                      />
                      <span className="text-sm">{opt}</span>
                    </label>
                  );
                })}
              </div>
            </span>
            {errorMsg && (
              <span className="wpcf7-not-valid-tip mt-1 text-xs text-red-600 font-medium flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500" />
                <span>{errorMsg}</span>
              </span>
            )}
          </div>
        );
      }

      case 'radio': {
        const options = tag.values.length > 0 ? tag.values : tag.options;
        return (
          <div className="space-y-2">
            {labelText && (
              <div className="block text-sm font-semibold text-slate-800 tracking-tight">
                {labelText}
                {tag.isRequired && (
                  <span className="text-red-500 font-bold ml-1" title="Required">
                    *
                  </span>
                )}
              </div>
            )}
            <span className="wpcf7-form-control-wrap block" data-name={tag.name}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                {options.map((opt, i) => {
                  const isChecked = value === opt;
                  return (
                    <label
                      key={i}
                      className={`wpcf7-list-item flex items-center space-x-3 px-3.5 py-2.5 rounded-lg border transition-all cursor-pointer select-none ${
                        isChecked
                          ? 'bg-blue-50/70 border-blue-300 text-blue-900 font-medium shadow-2xs'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={tag.name}
                        value={opt}
                        checked={isChecked}
                        onChange={() => handleInputChange(tag.name, opt)}
                        className="wpcf7-form-control wpcf7-radio w-4 h-4 text-blue-600 border-slate-300 focus:ring-blue-500 cursor-pointer"
                      />
                      <span className="text-sm">{opt}</span>
                    </label>
                  );
                })}
              </div>
            </span>
            {errorMsg && (
              <span className="wpcf7-not-valid-tip mt-1 text-xs text-red-600 font-medium flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500" />
                <span>{errorMsg}</span>
              </span>
            )}
          </div>
        );
      }

      case 'acceptance':
        return (
          <div className="space-y-1.5">
            <span className="wpcf7-form-control-wrap block" data-name={tag.name}>
              <label
                className={`wpcf7-acceptance flex items-start space-x-3 p-3.5 rounded-lg border transition-all cursor-pointer ${
                  value
                    ? 'bg-emerald-50/50 border-emerald-300 shadow-2xs'
                    : errorMsg
                    ? 'bg-red-50/30 border-red-300'
                    : 'bg-slate-50/70 hover:bg-slate-100/60 border-slate-200'
                }`}
              >
                <input
                  id={inputId}
                  type="checkbox"
                  name={tag.name}
                  checked={Boolean(value)}
                  onChange={(e) => handleInputChange(tag.name, e.target.checked)}
                  className="wpcf7-form-control wpcf7-acceptance w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 mt-0.5 shrink-0 cursor-pointer"
                />
                <span 
                  className="text-xs text-slate-700 font-medium leading-relaxed select-none [&_a]:text-blue-600 [&_a]:underline hover:[&_a]:text-blue-700"
                  dangerouslySetInnerHTML={{ __html: labelText || tag.contentInside || 'I accept the terms and conditions.' }}
                />
              </label>
            </span>
            {errorMsg && (
              <span className="wpcf7-not-valid-tip mt-1 text-xs text-red-600 font-medium flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500" />
                <span>{errorMsg}</span>
              </span>
            )}
          </div>
        );

      case 'quiz': {
        const currentPair = quizQuestions[tag.name] || (tag.quizPairs && tag.quizPairs[0]);
        const questionPrompt = currentPair ? currentPair.question : labelText || 'What is 7 + 5?';

        return (
          <div className="space-y-2 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-700">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Anti-Spam Security Quiz:</span>
              <span className="font-bold text-slate-900 font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                {questionPrompt}
              </span>
            </div>
            <span className="wpcf7-form-control-wrap block" data-name={tag.name}>
              <input
                id={inputId}
                type="text"
                name={tag.name}
                value={value}
                onChange={(e) => handleInputChange(tag.name, e.target.value)}
                placeholder="Enter the quiz answer..."
                className={baseInputClasses}
              />
            </span>
            {errorMsg && (
              <span className="wpcf7-not-valid-tip mt-1 text-xs text-red-600 font-medium flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500" />
                <span>{errorMsg}</span>
              </span>
            )}
          </div>
        );
      }

      case 'file': {
        const currentFile = uploadedFiles[tag.name];

        return (
          <div className="space-y-2">
            {labelText && (
              <label htmlFor={inputId} className="block text-sm font-semibold text-slate-800 tracking-tight">
                {labelText}
                {tag.isRequired && (
                  <span className="text-red-500 font-bold ml-1" title="Required">
                    *
                  </span>
                )}
              </label>
            )}

            <span className="wpcf7-form-control-wrap block" data-name={tag.name}>
              {!currentFile ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(tag.name);
                  }}
                  onDragLeave={() => setIsDragOver(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(null);
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      handleFileChange(tag.name, e.dataTransfer.files[0]);
                    }
                  }}
                  className={`border-2 border-dashed rounded-xl p-5 text-center transition-all ${
                    isDragOver === tag.name
                      ? 'border-blue-500 bg-blue-50/50'
                      : errorMsg
                      ? 'border-red-300 bg-red-50/20'
                      : 'border-slate-200 hover:border-slate-300 bg-slate-50/40 hover:bg-slate-50'
                  }`}
                >
                  <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <div className="text-xs text-slate-600 mb-1">
                    <label className="font-semibold text-blue-600 hover:text-blue-700 cursor-pointer underline underline-offset-2">
                      Browse file
                      <input
                        type="file"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            handleFileChange(tag.name, e.target.files[0]);
                          }
                        }}
                        className="hidden"
                      />
                    </label>{' '}
                    or drag & drop here
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {tag.filetypes ? `Allowed: ${tag.filetypes.join(', ')}` : 'Any document'}
                    {tag.limitBytes ? ` • Max ${(tag.limitBytes / (1024 * 1024)).toFixed(0)}MB` : ''}
                  </p>
                </div>
              ) : (
                <div className="flex items-center justify-between p-3 bg-blue-50/60 border border-blue-200 rounded-lg">
                  <div className="flex items-center space-x-2.5 truncate">
                    <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="text-xs font-semibold text-slate-800 truncate">{currentFile.name}</span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      ({(currentFile.size / 1024).toFixed(0)} KB)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleFileChange(tag.name, null)}
                    className="p-1 text-slate-400 hover:text-red-600 hover:bg-white rounded transition-colors cursor-pointer"
                    title="Remove file"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </span>

            {errorMsg && (
              <span className="wpcf7-not-valid-tip mt-1 text-xs text-red-600 font-medium flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500" />
                <span>{errorMsg}</span>
              </span>
            )}
          </div>
        );
      }

      case 'submit':
        return (
          <div className="pt-2">
            <span className="wpcf7-form-control-wrap inline-block" data-name="submit">
              <button
                type="submit"
                disabled={isSubmitting}
                className={`wpcf7-form-control wpcf7-submit w-full sm:w-auto px-7 py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm rounded-lg shadow-sm hover:shadow transition-all inline-flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${tag.classes.join(' ')}`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting message...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>{tag.defaultValue || 'Send Message'}</span>
                  </>
                )}
              </button>
            </span>
          </div>
        );

      default:
        return null;
    }
  };


  
  const handleCssChange = (newCss: string) => {
    if (!onFormUpdate) return;
    const { cleanContent } = extractFormStylesAndScripts(form.formContent);
    const updatedContent = `<style>\n${newCss}\n</style>\n${cleanContent}\n` + (embeddedScripts.length > 0 ? `<script>\n${embeddedScripts.join('\n')}\n</script>` : '');
    onFormUpdate({ ...form, formContent: updatedContent });
  };

  const handleJsChange = (newJs: string) => {
    if (!onFormUpdate) return;
    const { cleanContent } = extractFormStylesAndScripts(form.formContent);
    const updatedContent = (embeddedStyles.length > 0 ? `<style>\n${embeddedStyles.join('\n')}\n</style>\n` : '') + `${cleanContent}\n<script>\n${newJs}\n</script>`;
    onFormUpdate({ ...form, formContent: updatedContent });
  };

  const handleRulesChange = (newRules: string) => {
    if (!onFormUpdate) return;
    onFormUpdate({ ...form, additionalSettings: newRules });
  };

  const renderNativeHtmlContent = (rawFormContent: string) => {
    const { cleanContent } = extractFormStylesAndScripts(rawFormContent);

    let preprocessed = cleanContent
      .replace(/\[group\*?\s+([a-zA-Z0-9_-]+)[^\]]*\]/gi, '<cf7-group data-name="$1">')
      .replace(/\[\/group\]/gi, '</cf7-group>')
      .replace(/\[acceptance\*?\s+([^\]]+)\]([\s\S]*?)\[\/acceptance\]/gi, '<cf7-acceptance data-tag="[acceptance $1]">$2</cf7-acceptance>')
      .replace(/\[([a-zA-Z*_-]+)[^\]]*\]/gi, (match, typeToken) => {
        const type = typeToken.replace('*', '').toLowerCase();
        if (['group', '/group', 'acceptance', '/acceptance'].includes(type)) return match;
        return `<cf7-field data-tag="${match.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}"></cf7-field>`;
      });

    const parseOptions: any = {
      replace: (domNode: DOMNode) => {
        const el = domNode as Element;
        if (el.type === 'tag') {
          if (el.name === 'cf7-field') {
            const tagStr = el.attribs['data-tag'];
            const parsedTag = parseSingleTag(tagStr);
            if (parsedTag) {
              if (parsedTag.type === 'submit') {
                return (
                  <span className="wpcf7-form-control-wrap inline-block w-full sm:w-auto" data-name="submit">
                    <input
                      type="submit"
                      disabled={isSubmitting}
                      value={isSubmitting ? 'Submitting...' : (parsedTag.defaultValue || 'Send Message')}
                      className={`wpcf7-form-control wpcf7-submit px-7 py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm rounded-lg shadow-sm hover:shadow transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${parsedTag.classes.join(' ')}`}
                    />
                  </span>
                );
              }
              return renderTagControl(parsedTag, undefined);
            }
            return <></>;
          }
          if (el.name === 'cf7-group') {
            const groupName = el.attribs['data-name'] || '';
            const isVisible = isTargetVisible([groupName], conditionalRules, formData);
            if (!isVisible) return <></>;
            return (
              <div data-id={groupName} className="wpcf7cf-group wpcf7-conditional-group">
                {domToReact(el.children as DOMNode[], parseOptions)}
              </div>
            );
          }
          if (el.name === 'cf7-acceptance') {
            const tagStr = el.attribs['data-tag'];
            const parsedTag = parseSingleTag(tagStr);
            if (parsedTag) {
              const errorMsg = fieldErrors[parsedTag.name];
              const value = !!formData[parsedTag.name];
              return (
                <div className="wpcf7-form-control-wrap-outer transition-all duration-150 mb-4 block">
                  <span className="wpcf7-form-control-wrap block relative" data-name={parsedTag.name}>
                    <span className="wpcf7-form-control wpcf7-acceptance">
                      <span className="wpcf7-list-item">
                        <label className="flex items-start space-x-3 group cursor-pointer w-full">
                          <input
                            type="checkbox"
                            name={parsedTag.name}
                            checked={value}
                            onChange={(e) => handleInputChange(parsedTag.name, e.target.checked)}
                            className="wpcf7-form-control w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 mt-0.5 shrink-0 cursor-pointer"
                          />
                          <span className="wpcf7-list-item-label text-xs text-slate-700 font-medium leading-relaxed select-none [&_a]:text-blue-600 [&_a]:underline hover:[&_a]:text-blue-700">
                            {domToReact(el.children as DOMNode[], parseOptions)}
                          </span>
                        </label>
                      </span>
                    </span>
                  </span>
                  {errorMsg && (
                    <span className="wpcf7-not-valid-tip mt-1 text-xs text-red-600 font-medium flex items-center space-x-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500" />
                      <span>{errorMsg}</span>
                    </span>
                  )}
                </div>
              );
            }
            return <></>;
          }
        }
      }
    };

    return parse(preprocessed, parseOptions);
  };

  const hasCustomCss = embeddedStyles && embeddedStyles.length > 0;
  const hasCustomJs = embeddedScripts && embeddedScripts.length > 0;

  return (
    <div className={`wpcf7 wpcf7-${form.shortcodeId || form.id} bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden ${className}`}>
      {/* Embedded Custom CSS Injection */}
      {hasCustomCss && (
        <style
          dangerouslySetInnerHTML={{
            __html: embeddedStyles.join('\n'),
          }}
        />
      )}

      {/* Form Title & Control Header */}
      {showShortcodeHeader && (
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-50" />
            <h2 className="text-base font-bold text-slate-900 mr-2">{form.title}</h2>
            
            <button
              onClick={() => setActiveTab('preview')}
              className={`px-3 py-1 text-[12px] font-semibold rounded-full border transition-colors ${
                activeTab === 'preview' 
                  ? 'bg-blue-100 text-blue-700 border-blue-200' 
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Live Form
            </button>
            
            {(hasCustomCss || activeTab === 'css' || onFormUpdate) && (
              <button
                onClick={() => setActiveTab('css')}
                className={`hidden sm:inline-flex items-center space-x-1 px-3 py-1 text-[12px] font-medium rounded-full border transition-colors ${
                  activeTab === 'css'
                    ? 'bg-purple-100 text-purple-700 border-purple-200'
                    : hasCustomCss 
                      ? 'bg-purple-50 text-purple-600 border-purple-100 hover:bg-purple-100/50'
                      : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Code className="w-3.5 h-3.5" />
                <span>Custom CSS</span>
              </button>
            )}

            {(hasCustomJs || activeTab === 'js' || onFormUpdate) && (
              <button
                onClick={() => setActiveTab('js')}
                className={`hidden sm:inline-flex items-center space-x-1 px-3 py-1 text-[12px] font-medium rounded-full border transition-colors ${
                  activeTab === 'js'
                    ? 'bg-amber-100 text-amber-700 border-amber-200'
                    : hasCustomJs
                      ? 'bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100/50'
                      : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>JS Listeners Active</span>
              </button>
            )}

            {(conditionalRules.length > 0 || activeTab === 'rules' || onFormUpdate) && (
              <button
                onClick={() => setActiveTab('rules')}
                className={`hidden sm:inline-flex items-center space-x-1 px-3 py-1 text-[12px] font-medium rounded-full border transition-colors ${
                  activeTab === 'rules'
                    ? 'bg-indigo-100 text-indigo-700 border-indigo-200'
                    : conditionalRules.length > 0
                      ? 'bg-indigo-50 text-indigo-600 border-indigo-100 hover:bg-indigo-100/50'
                      : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                }`}
                title={`Conditional Logic (${conditionalRules.length} rules)`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{conditionalRules.length} Conditional {conditionalRules.length === 1 ? 'Rule' : 'Rules'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Collapsible Event Log Drawer */}
      {showEventDrawer && (
        <div className="bg-slate-900 text-slate-200 px-6 py-4 border-b border-slate-800 text-xs animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span className="font-bold text-white uppercase tracking-wider text-[11px]">
                DOM Event Dispatcher & Listener Stream
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              Events: wpcf7submit, wpcf7mailsent, wpcf7invalid
            </span>
          </div>

          {eventLogs.length === 0 ? (
            <div className="text-slate-400 py-3 text-center italic">
              No form events dispatched yet. Submit the form or test invalid inputs to watch events fire in real time.
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {eventLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-slate-800/80 rounded-lg p-2.5 border border-slate-700 font-mono text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.eventName === 'wpcf7mailsent'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : log.eventName === 'wpcf7invalid'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                      }`}
                    >
                      {log.eventName}
                    </span>
                    <span className="text-slate-400">status: {log.status}</span>
                  </div>
                  <div className="text-slate-400 flex items-center space-x-3">
                    <span>{log.timestamp}</span>
                    <span className="text-slate-500">ID: {log.detail.contactFormId}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Interactive Form Body */}
      <div className="p-6 sm:p-8">
        
      {activeTab === 'css' && (
        <div className="p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-800">Custom CSS</h3>
            <p className="text-xs text-slate-500 mt-1">Edit the styles applied to this form.</p>
          </div>
          <textarea
            value={embeddedStyles.join('\n')}
            onChange={(e) => handleCssChange(e.target.value)}
            disabled={!onFormUpdate}
            className="w-full h-[400px] font-mono text-sm p-4 bg-slate-900 text-slate-50 rounded-lg border border-slate-700 focus:ring-2 focus:ring-purple-500 focus:outline-none"
            spellCheck={false}
          />
        </div>
      )}

      {activeTab === 'js' && (
        <div className="p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-800">JS Listeners Active</h3>
            <p className="text-xs text-slate-500 mt-1">Edit the JavaScript executed when this form renders.</p>
          </div>
          <textarea
            value={embeddedScripts.join('\n')}
            onChange={(e) => handleJsChange(e.target.value)}
            disabled={!onFormUpdate}
            className="w-full h-[400px] font-mono text-sm p-4 bg-slate-900 text-slate-50 rounded-lg border border-slate-700 focus:ring-2 focus:ring-amber-500 focus:outline-none"
            spellCheck={false}
          />
        </div>
      )}

      {activeTab === 'rules' && (
        <div className="p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-800">Conditional Rules (Additional Settings)</h3>
            <p className="text-xs text-slate-500 mt-1">Define visibility logic using Contact Form 7 Conditional Fields syntax.</p>
          </div>
          <textarea
            value={form.additionalSettings || ''}
            onChange={(e) => handleRulesChange(e.target.value)}
            disabled={!onFormUpdate}
            className="w-full h-[400px] font-mono text-sm p-4 bg-white text-slate-800 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            spellCheck={false}
          />
        </div>
      )}

      {activeTab === 'preview' && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          className="wpcf7-form space-y-5"
          data-status={
            submitStatus === 'idle'
              ? 'init'
              : submitStatus === 'success'
              ? 'sent'
              : submitStatus === 'validation_failed'
              ? 'invalid'
              : 'submitting'
          }
        >
          <div className="space-y-5">
            {renderNativeHtmlContent(form.formContent)}
          </div>

          {/* CF7 Response Output Banner */}
          {submitStatus !== 'idle' && (
            <div
              role="status"
              aria-live="polite"
              className={`wpcf7-response-output mt-6 p-4 rounded-xl text-sm border font-medium flex items-start space-x-3 animate-in fade-in slide-in-from-bottom-2 duration-200 ${
                submitStatus === 'success'
                  ? 'bg-emerald-50 text-emerald-950 border-emerald-300'
                  : 'bg-amber-50 text-amber-950 border-amber-300'
              }`}
            >
              {submitStatus === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 space-y-2">
                <p className="font-semibold">{responseMessage}</p>

                {submitStatus === 'success' && lastSubmission && (
                  <div className="pt-2 border-t border-emerald-200/60 flex flex-wrap items-center gap-3">
                    <span className="text-xs text-emerald-800">
                      Dispatched Mail To: <strong className="font-mono">{lastSubmission.generatedMail.to}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowMailModal(true)}
                      className="inline-flex items-center space-x-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded-lg transition-colors shadow-xs cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>View Outbound Email Payload</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </form>
      )}
      </div>

      {/* Outbound Email Preview Modal */}
      {showMailModal && lastSubmission && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Mail className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-base">Simulated Outbound Mail Payload</h3>
              </div>
              <button
                onClick={() => setShowMailModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm max-h-[70vh] overflow-y-auto">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex">
                  <span className="font-semibold text-slate-500 w-20 shrink-0">To:</span>
                  <span className="font-mono text-slate-800 font-medium">{lastSubmission.generatedMail.to}</span>
                </div>
                <div className="flex">
                  <span className="font-semibold text-slate-500 w-20 shrink-0">From:</span>
                  <span className="font-mono text-slate-800">{lastSubmission.generatedMail.from}</span>
                </div>
                <div className="flex">
                  <span className="font-semibold text-slate-500 w-20 shrink-0">Subject:</span>
                  <span className="font-medium text-slate-900">{lastSubmission.generatedMail.subject}</span>
                </div>
                {lastSubmission.generatedMail.headers && (
                  <div className="flex">
                    <span className="font-semibold text-slate-500 w-20 shrink-0">Headers:</span>
                    <span className="font-mono text-slate-700">{lastSubmission.generatedMail.headers}</span>
                  </div>
                )}
                {lastSubmission.generatedMail.attachments.length > 0 && (
                  <div className="flex">
                    <span className="font-semibold text-slate-500 w-20 shrink-0">Attachments:</span>
                    <span className="text-slate-700">{lastSubmission.generatedMail.attachments.join(', ')}</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                  Rendered Email Body
                </label>
                <pre className="bg-slate-950 text-emerald-400 p-4 rounded-xl text-xs font-mono whitespace-pre-wrap leading-relaxed border border-slate-800">
                  {lastSubmission.generatedMail.body}
                </pre>
              </div>

              <div className="text-xs text-slate-600 bg-blue-50 p-3.5 rounded-xl border border-blue-100 flex items-start space-x-2">
                <Check className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  This submission has been automatically logged into your <strong>Submissions Inbox</strong>.
                </span>
              </div>
            </div>

            <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowMailModal(false)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors shadow-2xs cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
