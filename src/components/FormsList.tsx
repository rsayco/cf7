import { useState } from 'react';
import { ContactForm, FormSubmission } from '../types';
import {
  Search,
  Plus,
  Copy,
  Check,
  Edit3,
  Trash2,
  CopyPlus,
  Sparkles,
  FormInput,
  Inbox,
  Calendar
} from 'lucide-react';

interface FormsListProps {
  forms: ContactForm[];
  submissions: FormSubmission[];
  onSelectFormForEdit: (form: ContactForm) => void;
  onSelectFormForPreview: (form: ContactForm) => void;
  onNewForm: () => void;
  onDuplicateForm: (formId: string) => void;
  onDeleteForm: (formId: string) => void;
}

export const FormsList: React.FC<FormsListProps> = ({
  forms,
  submissions,
  onSelectFormForEdit,
  onSelectFormForPreview,
  onNewForm,
  onDuplicateForm,
  onDeleteForm,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [formToDelete, setFormToDelete] = useState<ContactForm | null>(null);

  const filteredForms = forms.filter(
    (f) =>
      f.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.shortcodeId.includes(searchTerm) ||
      f.formContent.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopyShortcode = (form: ContactForm, e: React.MouseEvent) => {
    e.stopPropagation();
    const shortcode = `[contact-form-7 id="${form.shortcodeId}" title="${form.title}"]`;
    navigator.clipboard.writeText(shortcode);
    setCopiedId(form.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getSubmissionsCount = (formId: string) => {
    return submissions.filter((s) => s.formId === formId).length;
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Stats */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Contact Forms</h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage your WordPress forms, copy shortcodes, customize templates, and inspect submissions.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            id="btn-add-form-hero"
            onClick={onNewForm}
            className="inline-flex items-center px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-lg text-sm font-medium transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            <span>Add New Form</span>
          </button>
        </div>
      </div>

      {/* Search & Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search forms by title or ID..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div className="text-xs text-slate-500 flex items-center space-x-2">
          <span>Total Forms: <strong className="text-slate-800 font-semibold">{forms.length}</strong></span>
          <span>•</span>
          <span>Submissions Collected: <strong className="text-slate-800 font-semibold">{submissions.length}</strong></span>
        </div>
      </div>

      {/* Forms Table / Cards */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider">
              <tr>
                <th scope="col" className="px-6 py-3.5 text-left">
                  Title & Status
                </th>
                <th scope="col" className="px-6 py-3.5 text-left">
                  Shortcode
                </th>
                <th scope="col" className="px-6 py-3.5 text-center">
                  Submissions
                </th>
                <th scope="col" className="px-6 py-3.5 text-left">
                  Date
                </th>
                <th scope="col" className="px-6 py-3.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100 text-sm">
              {filteredForms.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                    <FormInput className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                    <p className="font-medium text-slate-600">No contact forms found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {searchTerm ? 'Try a different search term.' : 'Click "Add New Form" to get started.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredForms.map((form) => {
                  const subCount = getSubmissionsCount(form.id);
                  const isCopied = copiedId === form.id;

                  return (
                    <tr
                      key={form.id}
                      className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                      onClick={() => onSelectFormForEdit(form)}
                    >
                      {/* Title */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0 border border-blue-100">
                            <FormInput className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                              {form.title}
                            </div>
                            <div className="text-xs text-slate-400 flex items-center space-x-2 mt-0.5">
                              <span>Author: admin</span>
                              <span>•</span>
                              <span className="capitalize text-emerald-600 font-medium">{form.status}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Shortcode */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <code className="bg-slate-100 text-slate-800 text-xs px-2.5 py-1 rounded border border-slate-200 font-mono select-all">
                            [contact-form-7 id="{form.shortcodeId}" title="{form.title}"]
                          </code>
                          <button
                            type="button"
                            onClick={(e) => handleCopyShortcode(form, e)}
                            title="Copy Shortcode"
                            className="p-1.5 rounded-md hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition-colors"
                          >
                            {isCopied ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Submissions count */}
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                          <Inbox className="w-3.5 h-3.5 mr-1 text-slate-500" />
                          {subCount}
                        </span>
                      </td>

                      {/* Date */}
                      <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500">
                        <div className="flex items-center space-x-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{form.updatedAt}</span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 whitespace-nowrap text-right text-xs font-medium">
                        <div
                          className="flex items-center justify-end space-x-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectFormForPreview(form)}
                            title="Test Live Form"
                            className="px-2.5 py-1.5 text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors inline-flex items-center space-x-1"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Test</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onSelectFormForEdit(form)}
                            title="Edit Form & Mail"
                            className="px-2.5 py-1.5 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors inline-flex items-center space-x-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onDuplicateForm(form.id)}
                            title="Duplicate Form"
                            className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <CopyPlus className="w-4 h-4" />
                          </button>

                          {forms.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFormToDelete(form);
                              }}
                              title="Delete Form"
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {formToDelete && (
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
                Are you sure you want to delete <strong className="text-slate-900">"{formToDelete.title}"</strong>? This will permanently remove this form template, additional conditional rules, and associated configurations.
              </p>
            </div>
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-end space-x-2.5">
              <button
                type="button"
                onClick={() => setFormToDelete(null)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteForm(formToDelete.id);
                  setFormToDelete(null);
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
