import { useState, useRef, useEffect } from 'react';
import { ContactForm, TagType, FormSubmission } from '../types';
import { getAvailableMailTags } from '../utils/parser';
import { TagGeneratorModal } from './TagGeneratorModal';
import { LiveFormRenderer } from './LiveFormRenderer';
import { VisualRuleBuilder } from './VisualRuleBuilder';

import {
  Save,
  Copy,
  Check,
  Code,
  Mail,
  MessageSquare,
  Sliders,
  Sparkles,
  Columns,
  Eye,
  Info,
  CheckCircle2,
  Trash2
} from 'lucide-react';

interface FormEditorProps {
  form: ContactForm;
  onSaveForm: (updatedForm: ContactForm) => void;
  onTestForm: (form: ContactForm) => void;
  onSubmissionCreated: (submission: FormSubmission) => void;
  onDeleteForm?: (formId: string) => void;
}

export const FormEditor: React.FC<FormEditorProps> = ({
  form: initialForm,
  onSaveForm,
  onTestForm,
  onSubmissionCreated,
  onDeleteForm,
}) => {
  const [form, setForm] = useState<ContactForm>(initialForm);
  const [activeTab, setActiveTab] = useState<'form' | 'mail' | 'messages' | 'settings'>('form');
  const [splitView, setSplitView] = useState(false);
  const [activeTagModal, setActiveTagModal] = useState<TagType | null>(null);
  const [copiedShortcode, setCopiedShortcode] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [mail2Enabled, setMail2Enabled] = useState(Boolean(initialForm.mail2?.active));
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync if initialForm changes
  useEffect(() => {
    setForm(initialForm);
    setMail2Enabled(Boolean(initialForm.mail2?.active));
  }, [initialForm.id]);

  const availableMailTags = getAvailableMailTags(form.formContent);

  const handleCopyShortcode = () => {
    const code = `[contact-form-7 id="${form.shortcodeId}" title="${form.title}"]`;
    navigator.clipboard.writeText(code);
    setCopiedShortcode(true);
    setTimeout(() => setCopiedShortcode(false), 2000);
  };

  const handleSave = () => {
    const updated: ContactForm = {
      ...form,
      updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      mail2: mail2Enabled
        ? {
            active: true,
            recipient: form.mail2?.recipient || '[your-email]',
            sender: form.mail2?.sender || form.mail.sender,
            subject: form.mail2?.subject || `Re: ${form.mail.subject}`,
            additionalHeaders: form.mail2?.additionalHeaders || '',
            body: form.mail2?.body || 'Thank you for your message.',
            attachments: form.mail2?.attachments || '',
            useHtml: form.mail2?.useHtml || false,
            excludeBlank: form.mail2?.excludeBlank || true,
          }
        : undefined,
    };
    onSaveForm(updated);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleInsertTagAtCursor = (tagString: string) => {
    if (!textareaRef.current) {
      setForm(prev => ({ ...prev, formContent: prev.formContent + '\n' + tagString }));
      return;
    }

    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = form.formContent;

    const newContent = text.substring(0, start) + tagString + text.substring(end);
    setForm(prev => ({ ...prev, formContent: newContent }));

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + tagString.length, start + tagString.length);
    }, 50);
  };

  const tagButtons: Array<{ label: string; type: TagType }> = [
    { label: 'text', type: 'text' },
    { label: 'email', type: 'email' },
    { label: 'URL', type: 'url' },
    { label: 'tel', type: 'tel' },
    { label: 'number', type: 'number' },
    { label: 'date', type: 'date' },
    { label: 'text area', type: 'textarea' },
    { label: 'drop-down menu', type: 'select' },
    { label: 'checkboxes', type: 'checkbox' },
    { label: 'radio buttons', type: 'radio' },
    { label: 'acceptance', type: 'acceptance' },
    { label: 'quiz', type: 'quiz' },
    { label: 'file', type: 'file' },
    { label: 'group', type: 'group' },
    { label: 'submit', type: 'submit' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 max-w-xl">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
              Form Title
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
              placeholder="e.g. Contact form 1"
              className="w-full px-3.5 py-2 text-lg font-bold text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div className="flex items-center space-x-2.5">
            {onDeleteForm && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 text-sm font-medium rounded-lg transition-colors inline-flex items-center space-x-1.5 border border-red-200/50"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Form</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onTestForm(form)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors inline-flex items-center space-x-1.5"
            >
              <Eye className="w-4 h-4 text-slate-500" />
              <span>Full Test View</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              id="btn-save-contact-form"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors shadow-sm inline-flex items-center space-x-1.5"
            >
              {saveSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  <span>Saved!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Form</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Shortcode banner */}
        <div className="bg-blue-50/70 border border-blue-200/80 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="text-slate-700 flex items-center space-x-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Copy this shortcode and paste it into your post, page, or widget content:
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <code className="bg-white text-blue-900 px-2.5 py-1 rounded border border-blue-200 font-mono select-all">
              [contact-form-7 id="{form.shortcodeId}" title="{form.title}"]
            </code>
            <button
              type="button"
              onClick={handleCopyShortcode}
              className="p-1 rounded bg-white hover:bg-slate-100 border border-blue-200 text-blue-700 transition-colors"
              title="Copy Shortcode"
            >
              {copiedShortcode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Editor Main Section with Tabs */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
        {/* Navigation Tabs Header */}
        <div className="bg-slate-50 border-b border-slate-200 px-4 flex flex-wrap items-center justify-between">
          <nav className="flex space-x-2 -mb-px">
            <button
              onClick={() => setActiveTab('form')}
              className={`py-3.5 px-4 text-sm font-semibold border-b-2 transition-colors inline-flex items-center space-x-2 ${
                activeTab === 'form'
                  ? 'border-blue-600 text-blue-600 bg-white rounded-t-lg border-t border-l border-r border-slate-200'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Code className="w-4 h-4" />
              <span>Form Template</span>
            </button>

            <button
              onClick={() => setActiveTab('mail')}
              className={`py-3.5 px-4 text-sm font-semibold border-b-2 transition-colors inline-flex items-center space-x-2 ${
                activeTab === 'mail'
                  ? 'border-blue-600 text-blue-600 bg-white rounded-t-lg border-t border-l border-r border-slate-200'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Mail className="w-4 h-4" />
              <span>Mail Configuration</span>
            </button>

            <button
              onClick={() => setActiveTab('messages')}
              className={`py-3.5 px-4 text-sm font-semibold border-b-2 transition-colors inline-flex items-center space-x-2 ${
                activeTab === 'messages'
                  ? 'border-blue-600 text-blue-600 bg-white rounded-t-lg border-t border-l border-r border-slate-200'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Messages</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`py-3.5 px-4 text-sm font-semibold border-b-2 transition-colors inline-flex items-center space-x-2 ${
                activeTab === 'settings'
                  ? 'border-blue-600 text-blue-600 bg-white rounded-t-lg border-t border-l border-r border-slate-200'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sliders className="w-4 h-4" />
              <span>Additional Settings</span>
            </button>
          </nav>

          {activeTab === 'form' && (
            <div className="py-2">
              <button
                type="button"
                onClick={() => setSplitView(!splitView)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors inline-flex items-center space-x-1.5 ${
                  splitView
                    ? 'bg-blue-50 text-blue-700 border-blue-300'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>{splitView ? 'Close Live Preview' : 'Side-by-side Live Preview'}</span>
              </button>
            </div>
          )}
        </div>

        {/* TAB 1: FORM TEMPLATE */}
        {activeTab === 'form' && (
          <div className="p-6">
            <div className={`grid gap-6 ${splitView ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
              <div className="space-y-4">
                {/* Tag generator toolbar */}
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    Form-tag generator toolbar
                  </span>
                  <div className="flex flex-wrap gap-1.5 p-2 bg-slate-50 rounded-lg border border-slate-200">
                    {tagButtons.map((btn) => (
                      <button
                        key={btn.type}
                        type="button"
                        onClick={() => setActiveTagModal(btn.type)}
                        className="px-2.5 py-1 bg-white hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 text-slate-700 text-xs font-medium rounded border border-slate-200 transition-all shadow-2xs"
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Form Content Textarea */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Form Template HTML & Shortcode Tags</span>
                    <span>Supports CF7 shortcode tags & standard HTML markup</span>
                  </div>
                  <textarea
                    ref={textareaRef}
                    value={form.formContent}
                    onChange={(e) => setForm(prev => ({ ...prev, formContent: e.target.value }))}
                    rows={16}
                    className="w-full p-4 font-mono text-sm bg-slate-950 text-emerald-400 rounded-lg border border-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
                    spellCheck={false}
                  />
                </div>
              </div>

              {/* Live Preview Side Panel (if Split View is enabled) */}
              {splitView && (
                <div className="space-y-2 border-t lg:border-t-0 lg:border-l border-slate-200 lg:pl-6 pt-4 lg:pt-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-blue-600 uppercase tracking-wide flex items-center space-x-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Live Rendered Preview</span>
                    </span>
                    <span className="text-[11px] text-slate-400">Updates in real-time</span>
                  </div>
                  <LiveFormRenderer
                    form={form}
                    onSubmissionCreated={onSubmissionCreated}
                    className="bg-slate-50"
                    onFormUpdate={setForm}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: MAIL CONFIGURATION */}
        {activeTab === 'mail' && (
          <div className="p-6 space-y-8">
            {/* Available Mail-Tags Helper Bar */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <div className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                <span>In the following fields, you can use these mail-tags:</span>
                <span className="text-[11px] text-slate-400 font-normal">Extracted from your form template</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {availableMailTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`[${tag}]`);
                    }}
                    title="Click to copy mail-tag"
                    className="bg-white hover:bg-blue-50 hover:text-blue-700 text-slate-800 text-xs px-2.5 py-1 rounded border border-slate-300 font-mono transition-colors shadow-2xs"
                  >
                    [{tag}]
                  </button>
                ))}
                {/* Special Tags */}
                {['_date', '_time', '_remote_ip', '_user_agent', '_url'].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`[${tag}]`);
                    }}
                    title="System special tag"
                    className="bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs px-2 py-0.5 rounded border border-slate-200 font-mono"
                  >
                    [{tag}]
                  </button>
                ))}
              </div>
            </div>

            {/* Mail (1) Section */}
            <div className="space-y-4">
              <h3 className="font-bold text-slate-800 text-base border-b pb-2">Mail (1)</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">To</label>
                  <input
                    type="text"
                    value={form.mail.recipient}
                    onChange={(e) =>
                      setForm(prev => ({
                        ...prev,
                        mail: { ...prev.mail, recipient: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">From</label>
                  <input
                    type="text"
                    value={form.mail.sender}
                    onChange={(e) =>
                      setForm(prev => ({
                        ...prev,
                        mail: { ...prev.mail, sender: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
                <input
                  type="text"
                  value={form.mail.subject}
                  onChange={(e) =>
                    setForm(prev => ({
                      ...prev,
                      mail: { ...prev.mail, subject: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Additional headers (Reply-To, Cc, Bcc)
                </label>
                <textarea
                  value={form.mail.additionalHeaders}
                  onChange={(e) =>
                    setForm(prev => ({
                      ...prev,
                      mail: { ...prev.mail, additionalHeaders: e.target.value },
                    }))
                  }
                  rows={2}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  placeholder="Reply-To: [your-email]&#10;Cc: team@example.com"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Message body</label>
                <textarea
                  value={form.mail.body}
                  onChange={(e) =>
                    setForm(prev => ({
                      ...prev,
                      mail: { ...prev.mail, body: e.target.value },
                    }))
                  }
                  rows={8}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">File attachments</label>
                  <input
                    type="text"
                    value={form.mail.attachments}
                    onChange={(e) =>
                      setForm(prev => ({
                        ...prev,
                        mail: { ...prev.mail, attachments: e.target.value },
                      }))
                    }
                    placeholder="[your-file]"
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div className="space-y-2 pt-5">
                  <label className="inline-flex items-center text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.mail.useHtml}
                      onChange={(e) =>
                        setForm(prev => ({
                          ...prev,
                          mail: { ...prev.mail, useHtml: e.target.checked },
                        }))
                      }
                      className="rounded border-slate-300 text-blue-600 mr-2"
                    />
                    Use HTML content type
                  </label>
                  <br />
                  <label className="inline-flex items-center text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.mail.excludeBlank}
                      onChange={(e) =>
                        setForm(prev => ({
                          ...prev,
                          mail: { ...prev.mail, excludeBlank: e.target.checked },
                        }))
                      }
                      className="rounded border-slate-300 text-blue-600 mr-2"
                    />
                    Exclude lines with blank mail-tags from output
                  </label>
                </div>
              </div>
            </div>

            {/* Mail (2) Toggle Section */}
            <div className="pt-6 border-t border-slate-200 space-y-4">
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  id="mail2-toggle"
                  checked={mail2Enabled}
                  onChange={(e) => setMail2Enabled(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="mail2-toggle" className="font-bold text-slate-800 text-sm cursor-pointer">
                  Use Mail (2) — Autoresponder / Confirmation Email
                </label>
              </div>

              {mail2Enabled && (
                <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4 animate-in fade-in duration-200">
                  <p className="text-xs text-slate-500">
                    Mail (2) is an additional mail template often used as an autoresponder to the user who submitted the form.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">To</label>
                      <input
                        type="text"
                        value={form.mail2?.recipient || '[your-email]'}
                        onChange={(e) =>
                          setForm(prev => ({
                            ...prev,
                            mail2: {
                              active: true,
                              recipient: e.target.value,
                              sender: prev.mail2?.sender || prev.mail.sender,
                              subject: prev.mail2?.subject || `Re: ${prev.mail.subject}`,
                              additionalHeaders: prev.mail2?.additionalHeaders || '',
                              body: prev.mail2?.body || 'Thank you for reaching out.',
                              attachments: prev.mail2?.attachments || '',
                              useHtml: prev.mail2?.useHtml || false,
                              excludeBlank: prev.mail2?.excludeBlank || true,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
                      <input
                        type="text"
                        value={form.mail2?.subject || 'Thank you for your submission'}
                        onChange={(e) =>
                          setForm(prev => ({
                            ...prev,
                            mail2: {
                              active: true,
                              recipient: prev.mail2?.recipient || '[your-email]',
                              sender: prev.mail2?.sender || prev.mail.sender,
                              subject: e.target.value,
                              additionalHeaders: prev.mail2?.additionalHeaders || '',
                              body: prev.mail2?.body || 'Thank you for reaching out.',
                              attachments: prev.mail2?.attachments || '',
                              useHtml: prev.mail2?.useHtml || false,
                              excludeBlank: prev.mail2?.excludeBlank || true,
                            },
                          }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Message Body</label>
                    <textarea
                      value={form.mail2?.body || 'Hi [your-name],\n\nThank you for contacting us! We received your message and will respond soon.'}
                      onChange={(e) =>
                        setForm(prev => ({
                          ...prev,
                          mail2: {
                            active: true,
                            recipient: prev.mail2?.recipient || '[your-email]',
                            sender: prev.mail2?.sender || prev.mail.sender,
                            subject: prev.mail2?.subject || 'Thank you',
                            additionalHeaders: prev.mail2?.additionalHeaders || '',
                            body: e.target.value,
                            attachments: prev.mail2?.attachments || '',
                            useHtml: prev.mail2?.useHtml || false,
                            excludeBlank: prev.mail2?.excludeBlank || true,
                          },
                        }))
                      }
                      rows={5}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: MESSAGES */}
        {activeTab === 'messages' && (
          <div className="p-6 space-y-6">
            <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200">
              Edit the text messages used in various situations of form submission.
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sender's message was sent successfully
                </label>
                <input
                  type="text"
                  value={form.messages.mailSentOk}
                  onChange={(e) =>
                    setForm(prev => ({
                      ...prev,
                      messages: { ...prev.messages, mailSentOk: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sender's message failed to send
                </label>
                <input
                  type="text"
                  value={form.messages.mailSentNg}
                  onChange={(e) =>
                    setForm(prev => ({
                      ...prev,
                      messages: { ...prev.messages, mailSentNg: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Validation errors occurred
                </label>
                <input
                  type="text"
                  value={form.messages.validationError}
                  onChange={(e) =>
                    setForm(prev => ({
                      ...prev,
                      messages: { ...prev.messages, validationError: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  There is a field that the sender must fill in (Required Field)
                </label>
                <input
                  type="text"
                  value={form.messages.invalidRequired}
                  onChange={(e) =>
                    setForm(prev => ({
                      ...prev,
                      messages: { ...prev.messages, invalidRequired: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Acceptance terms condition wasn't checked
                </label>
                <input
                  type="text"
                  value={form.messages.acceptanceMissing}
                  onChange={(e) =>
                    setForm(prev => ({
                      ...prev,
                      messages: { ...prev.messages, acceptanceMissing: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Uploaded file is too large
                  </label>
                  <input
                    type="text"
                    value={form.messages.uploadFileTooLarge}
                    onChange={(e) =>
                      setForm(prev => ({
                        ...prev,
                        messages: { ...prev.messages, uploadFileTooLarge: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Uploaded file is of invalid type
                  </label>
                  <input
                    type="text"
                    value={form.messages.uploadFileTypeError}
                    onChange={(e) =>
                      setForm(prev => ({
                        ...prev,
                        messages: { ...prev.messages, uploadFileTypeError: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Answer to the quiz is incorrect
                </label>
                <input
                  type="text"
                  value={form.messages.quizAnswerWrong}
                  onChange={(e) =>
                    setForm(prev => ({
                      ...prev,
                      messages: { ...prev.messages, quizAnswerWrong: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ADDITIONAL SETTINGS */}
        {activeTab === 'settings' && (
          <div className="p-6 space-y-6">
            <div className="text-xs text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <p className="font-semibold text-slate-800 text-sm">Contact Form 7 & Conditional Fields Directives</p>
              <p>
                Configure standard plugin directives or Contact Form 7 Conditional Fields rules here. Rules automatically control field/group visibility in the Live Rendered Preview.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 font-mono text-slate-800 space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Conditional Fields Syntax</div>
                  <div className="text-blue-600">show [group-name] if [field] equals "Value"</div>
                  <div className="text-blue-600">hide [group-name] if [field] not equals "Value"</div>
                  <div className="text-blue-600">show [group-name] if [field] is not empty</div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border border-slate-200 font-mono text-slate-800 space-y-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Standard Directives</div>
                  <div>demo_mode: on</div>
                  <div>subscribers_only: true</div>
                  <div>skip_mail: on</div>
                </div>
              </div>
            </div>

            
            <VisualRuleBuilder
              additionalSettings={form.additionalSettings || ''}
              onChange={(val) => setForm(prev => ({ ...prev, additionalSettings: val }))}
            />
          </div>
        )}
      </div>

      {/* Tag Generator Modal */}
      {activeTagModal && (
        <TagGeneratorModal
          isOpen={Boolean(activeTagModal)}
          onClose={() => setActiveTagModal(null)}
          tagType={activeTagModal}
          onInsertTag={handleInsertTagAtCursor}
        />
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150 animate-duration-150">
            <div className="p-6">
              <div className="flex items-center space-x-3 text-red-600 mb-4">
                <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center border border-red-100 shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">Delete Contact Form</h3>
                  <p className="text-xs text-slate-500 font-medium">This action is irreversible</p>
                </div>
              </div>
              <p className="text-slate-600 text-sm leading-relaxed">
                Are you sure you want to delete <strong className="text-slate-900">"{form.title}"</strong>? This will permanently remove this form template, additional conditional rules, and associated configurations.
              </p>
            </div>
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-end space-x-2.5">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteForm) {
                    onDeleteForm(form.id);
                  }
                  setShowDeleteConfirm(false);
                }}
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
              >
                Delete Form
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
