import { useState } from 'react';
import { ContactForm, FormSubmission } from '../types';
import { LiveFormRenderer } from './LiveFormRenderer';
import {
  Smartphone,
  Tablet,
  Monitor,
  Maximize2,
  Copy,
  Check,
  ChevronDown,
  Layout,
  Globe,
  Inbox
} from 'lucide-react';

interface LiveTesterViewProps {
  forms: ContactForm[];
  selectedFormId: string;
  onSelectFormId: (id: string) => void;
  onSubmissionCreated: (submission: FormSubmission) => void;
  submissions: FormSubmission[];
}

export const LiveTesterView: React.FC<LiveTesterViewProps> = ({
  forms,
  selectedFormId,
  onSelectFormId,
  onSubmissionCreated,
  submissions,
}) => {
  const [deviceView, setDeviceView] = useState<'desktop' | 'tablet' | 'mobile' | 'full'>('desktop');
  const [previewMode, setPreviewMode] = useState<'card' | 'website'>('card');
  const [copiedCode, setCopiedCode] = useState(false);

  const activeForm = forms.find((f) => f.id === selectedFormId) || forms[0];
  const formSubmissionsCount = submissions.filter((s) => s.formId === activeForm?.id).length;

  const handleCopyEmbed = () => {
    if (!activeForm) return;
    const embed = `[contact-form-7 id="${activeForm.shortcodeId}" title="${activeForm.title}"]`;
    navigator.clipboard.writeText(embed);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  if (!activeForm) {
    return (
      <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
        No form selected. Please create or select a form from the Forms Manager.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar: Selector & Viewport & Theme Controls */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* Form Selector */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide shrink-0">
            Active Form:
          </label>
          <div className="relative min-w-64">
            <select
              value={activeForm.id}
              onChange={(e) => onSelectFormId(e.target.value)}
              className="w-full pl-3.5 pr-9 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer"
            >
              {forms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.title} (ID: {f.shortcodeId})
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

          <div className="hidden sm:flex items-center space-x-2 text-xs font-medium text-slate-500 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
            <Inbox className="w-3.5 h-3.5 text-blue-600" />
            <span>
              <strong>{formSubmissionsCount}</strong> {formSubmissionsCount === 1 ? 'submission' : 'submissions'} received
            </span>
          </div>
        </div>

        {/* Viewport controls, Preview style & Shortcode */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Mode Switcher */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
            <button
              onClick={() => setPreviewMode('card')}
              className={`px-2.5 py-1.5 rounded-md font-medium transition-colors inline-flex items-center space-x-1.5 ${
                previewMode === 'card'
                  ? 'bg-white text-blue-700 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Clean Form Card"
            >
              <Layout className="w-3.5 h-3.5" />
              <span>Form Card</span>
            </button>

            <button
              onClick={() => setPreviewMode('website')}
              className={`px-2.5 py-1.5 rounded-md font-medium transition-colors inline-flex items-center space-x-1.5 ${
                previewMode === 'website'
                  ? 'bg-white text-blue-700 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Full Website Context Preview"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Website Context</span>
            </button>
          </div>

          {/* Viewport Switcher */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
            <button
              onClick={() => setDeviceView('mobile')}
              className={`p-1.5 rounded-md transition-colors inline-flex items-center space-x-1 ${
                deviceView === 'mobile'
                  ? 'bg-white text-blue-700 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Mobile View (375px)"
            >
              <Smartphone className="w-4 h-4" />
              <span className="hidden sm:inline">Mobile</span>
            </button>

            <button
              onClick={() => setDeviceView('tablet')}
              className={`p-1.5 rounded-md transition-colors inline-flex items-center space-x-1 ${
                deviceView === 'tablet'
                  ? 'bg-white text-blue-700 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Tablet View (640px)"
            >
              <Tablet className="w-4 h-4" />
              <span className="hidden sm:inline">Tablet</span>
            </button>

            <button
              onClick={() => setDeviceView('desktop')}
              className={`p-1.5 rounded-md transition-colors inline-flex items-center space-x-1 ${
                deviceView === 'desktop'
                  ? 'bg-white text-blue-700 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Desktop View (768px)"
            >
              <Monitor className="w-4 h-4" />
              <span className="hidden sm:inline">Desktop</span>
            </button>

            <button
              onClick={() => setDeviceView('full')}
              className={`p-1.5 rounded-md transition-colors inline-flex items-center space-x-1 ${
                deviceView === 'full'
                  ? 'bg-white text-blue-700 shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Full Width"
            >
              <Maximize2 className="w-4 h-4" />
              <span className="hidden sm:inline">Full</span>
            </button>
          </div>

          {/* Copy Shortcode */}
          <button
            type="button"
            onClick={handleCopyEmbed}
            className="px-3.5 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-lg text-xs font-semibold transition-colors inline-flex items-center space-x-1.5 shadow-2xs"
          >
            {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCode ? 'Copied' : 'Copy Shortcode'}</span>
          </button>
        </div>
      </div>

      {/* Main Interactive Canvas */}
      <div className="flex justify-center bg-slate-100/80 p-4 sm:p-8 rounded-3xl border border-slate-200 min-h-[560px]">
        <div
          className={`w-full transition-all duration-300 ${
            deviceView === 'mobile'
              ? 'max-w-sm'
              : deviceView === 'tablet'
              ? 'max-w-xl'
              : deviceView === 'desktop'
              ? 'max-w-2xl'
              : 'max-w-4xl'
          }`}
        >
          {previewMode === 'website' ? (
            /* Simulated WordPress Site Container */
            <div className="bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden">
              {/* Simulated Browser Bar */}
              <div className="bg-slate-900 text-slate-300 px-4 py-2.5 flex items-center justify-between text-xs border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <div className="bg-slate-800 px-4 py-1 rounded-md text-slate-300 font-mono text-[11px] truncate max-w-xs">
                  https://example.com/{activeForm.slug}
                </div>
                <div className="w-12" />
              </div>

              {/* Simulated Site Header */}
              <div className="border-b border-slate-100 px-8 py-5 flex items-center justify-between bg-slate-50/50">
                <div className="font-serif font-bold text-slate-900 text-lg tracking-tight">
                  Company Name
                </div>
                <nav className="hidden sm:flex items-center space-x-6 text-xs font-medium text-slate-600">
                  <span>Home</span>
                  <span>About</span>
                  <span>Services</span>
                  <span className="text-blue-600 font-semibold underline underline-offset-4">Contact</span>
                </nav>
              </div>

              {/* Page Content & Form */}
              <div className="p-6 sm:p-10 space-y-6">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
                    Get in touch
                  </div>
                  <h1 className="text-2xl font-serif font-bold text-slate-900">{activeForm.title}</h1>
                  <p className="text-xs text-slate-500">
                    We welcome inquiries and respond promptly to all messages.
                  </p>
                </div>

                <LiveFormRenderer
                  form={activeForm}
                  onSubmissionCreated={onSubmissionCreated}
                  showShortcodeHeader={false}
                  className="shadow-none border-0 p-0"
                />
              </div>

              {/* Site Footer */}
              <div className="border-t border-slate-100 px-8 py-4 bg-slate-50 text-center text-[11px] text-slate-400">
                © {new Date().getFullYear()} Company. All rights reserved. Powered by Contact Form 7.
              </div>
            </div>
          ) : (
            /* Standalone Form Card */
            <LiveFormRenderer
              form={activeForm}
              onSubmissionCreated={onSubmissionCreated}
              showShortcodeHeader={true}
            />
          )}
        </div>
      </div>
    </div>
  );
};
