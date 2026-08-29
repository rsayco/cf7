import { useState } from 'react';
import { BookOpen, Copy, Check } from 'lucide-react';

export const CheatSheetModal: React.FC = () => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const copyCode = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const cheatSheetItems = [
    {
      category: 'Basic Input Tags',
      tags: [
        {
          name: 'Text field',
          syntax: '[text* your-name placeholder "Enter your name"]',
          desc: 'Standard single-line text input. Adding * makes it required.',
        },
        {
          name: 'Email field',
          syntax: '[email* your-email autocomplete:email placeholder "name@example.com"]',
          desc: 'Validates standard RFC email syntax.',
        },
        {
          name: 'URL field',
          syntax: '[url your-website placeholder "https://example.com"]',
          desc: 'Validates web address URL protocols.',
        },
        {
          name: 'Telephone field',
          syntax: '[tel* your-phone placeholder "+1 (555) 000-0000"]',
          desc: 'Telephone number input.',
        },
        {
          name: 'Number field',
          syntax: '[number* your-age min:18 max:99 step:1]',
          desc: 'Numeric input with min, max, and step validation.',
        },
        {
          name: 'Date field',
          syntax: '[date* event-date min:2026-01-01 step:7]',
          desc: 'HTML5 date picker with minimum and step attributes.',
        },
        {
          name: 'Text area',
          syntax: '[textarea* your-message 40x5 placeholder "Enter your message..."]',
          desc: 'Multi-line text area. 40x5 sets cols=40 and rows=5.',
        },
      ],
    },
    {
      category: 'Choice & Select Tags',
      tags: [
        {
          name: 'Drop-down menu',
          syntax: '[select* your-menu include_blank "Option 1" "Option 2" "Option 3"]',
          desc: 'Select dropdown with optional placeholder blank first option.',
        },
        {
          name: 'Checkboxes',
          syntax: '[checkbox your-hobbies "Design" "Coding" "Gaming"]',
          desc: 'Multiple selectable checkbox group. Add exclusive for single-choice.',
        },
        {
          name: 'Radio buttons',
          syntax: '[radio your-choice default:1 "Standard" "Express" "Overnight"]',
          desc: 'Single selectable radio buttons group with default selected index.',
        },
        {
          name: 'Acceptance Checkbox',
          syntax: '[acceptance your-consent] I agree to the terms [/acceptance]',
          desc: 'Terms & conditions consent verification.',
        },
      ],
    },
    {
      category: 'Security & Attachments',
      tags: [
        {
          name: 'Anti-Spam Quiz',
          syntax: '[quiz your-quiz "1+1=?|2" "Capital of France?|Paris"]',
          desc: 'Randomly shows a question and validates the corresponding answer.',
        },
        {
          name: 'File upload',
          syntax: '[file* your-resume filetypes:pdf|docx limit:5mb]',
          desc: 'File attachment upload field with size limit and MIME filtering.',
        },
        {
          name: 'Submit button',
          syntax: '[submit "Send Inquiry"]',
          desc: 'Form submit button triggering validation & AJAX dispatch.',
        },
      ],
    },
    {
      category: 'Special Mail Tags (System Variables)',
      tags: [
        {
          name: 'Submission Date & Time',
          syntax: '[_date] at [_time]',
          desc: 'Date and time when the form was submitted.',
        },
        {
          name: 'Remote IP Address',
          syntax: '[_remote_ip]',
          desc: 'IP address of the visitor submitting the form.',
        },
        {
          name: 'Visitor User Agent',
          syntax: '[_user_agent]',
          desc: 'Browser user-agent string of the sender.',
        },
        {
          name: 'Post Title & URL',
          syntax: '[_post_title] - [_post_url]',
          desc: 'Title and URL of the post/page where the form is embedded.',
        },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Contact Form 7 Tag Cheat Sheet</h1>
            <p className="text-sm text-slate-500 mt-1">
              Quick reference guide for form-tags, mail-tags, shortcode parameters, and custom directives.
            </p>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {cheatSheetItems.map((section, sIdx) => (
          <div
            key={section.category}
            className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden space-y-4 p-6"
          >
            <h2 className="text-base font-bold text-slate-800 pb-2 border-b border-slate-100 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-blue-600"></span>
              <span>{section.category}</span>
            </h2>

            <div className="space-y-4">
              {section.tags.map((item, idx) => {
                const uniqueId = sIdx * 100 + idx;
                const isCopied = copiedIndex === uniqueId;

                return (
                  <div key={item.name} className="space-y-1.5 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">{item.name}</span>
                      <button
                        type="button"
                        onClick={() => copyCode(item.syntax, uniqueId)}
                        className="text-xs text-blue-600 hover:text-blue-800 inline-flex items-center space-x-1"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-600 font-medium">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>

                    <code className="block bg-slate-950 text-emerald-400 p-2 rounded text-xs font-mono break-all select-all">
                      {item.syntax}
                    </code>

                    <p className="text-[11px] text-slate-500 leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
