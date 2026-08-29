import { useState } from 'react';
import { ContactForm, FormSubmission } from '../types';
import {
  Inbox,
  Search,
  Star,
  Trash2,
  Mail,
  Download,
  FileText,
  Paperclip
} from 'lucide-react';

interface SubmissionsInboxProps {
  submissions: FormSubmission[];
  forms: ContactForm[];
  onToggleStar: (submissionId: string) => void;
  onToggleRead: (submissionId: string) => void;
  onDeleteSubmission: (submissionId: string) => void;
  onClearAll: () => void;
}

export const SubmissionsInbox: React.FC<SubmissionsInboxProps> = ({
  submissions,
  forms,
  onToggleStar,
  onToggleRead,
  onDeleteSubmission,
  onClearAll,
}) => {
  const [selectedFormId, setSelectedFormId] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState<FormSubmission | null>(null);

  const filteredSubmissions = submissions.filter((sub) => {
    if (selectedFormId !== 'all' && sub.formId !== selectedFormId) return false;

    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();

    const dataString = JSON.stringify(sub.data).toLowerCase();
    const mailString = `${sub.generatedMail.subject} ${sub.generatedMail.to} ${sub.generatedMail.from} ${sub.generatedMail.body}`.toLowerCase();

    return (
      sub.formTitle.toLowerCase().includes(term) ||
      dataString.includes(term) ||
      mailString.includes(term)
    );
  });

  const handleExportCSV = () => {
    if (filteredSubmissions.length === 0) return;

    // Collect all field keys
    const allKeys = Array.from(
      new Set(filteredSubmissions.flatMap((s) => Object.keys(s.data)))
    );

    const headers = ['ID', 'Form', 'Date', ...allKeys, 'Mail Subject', 'Mail To'];
    const rows = filteredSubmissions.map((s) => [
      s.id,
      `"${s.formTitle.replace(/"/g, '""')}"`,
      `"${s.timestamp}"`,
      ...allKeys.map((k) => `"${String(s.data[k] ?? '').replace(/"/g, '""')}"`),
      `"${s.generatedMail.subject.replace(/"/g, '""')}"`,
      `"${s.generatedMail.to.replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `cf7-submissions-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportJSON = () => {
    if (filteredSubmissions.length === 0) return;
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(filteredSubmissions, null, 2));
    const link = document.createElement('a');
    link.setAttribute('href', dataStr);
    link.setAttribute('download', `cf7-submissions-${Date.now()}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const openDetail = (sub: FormSubmission) => {
    if (!sub.isRead) {
      onToggleRead(sub.id);
    }
    setSelectedSubmission(sub);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center space-x-2">
            <Inbox className="w-6 h-6 text-blue-600" />
            <span>Submissions Inbox</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Browse and manage all contact inquiries captured by your Contact Form 7 forms.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredSubmissions.length === 0}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors inline-flex items-center space-x-1 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportJSON}
            disabled={filteredSubmissions.length === 0}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors inline-flex items-center space-x-1 disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          {submissions.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="px-3 py-2 text-red-600 hover:bg-red-50 text-xs font-medium rounded-lg transition-colors inline-flex items-center space-x-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          {/* Form Filter */}
          <select
            value={selectedFormId}
            onChange={(e) => setSelectedFormId(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 text-slate-700"
          >
            <option value="all">All Contact Forms ({submissions.length})</option>
            {forms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.title} ({submissions.filter((s) => s.formId === f.id).length})
              </option>
            ))}
          </select>

          {/* Search Box */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search sender, email, body..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="text-xs text-slate-500">
          Showing <strong>{filteredSubmissions.length}</strong> of {submissions.length} messages
        </div>
      </div>

      {/* Submissions List / Table */}
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-hidden">
        {filteredSubmissions.length === 0 ? (
          <div className="py-16 px-6 text-center text-slate-400">
            <Inbox className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <h3 className="text-base font-semibold text-slate-700">No submissions yet</h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto mt-1">
              When visitors fill out your forms in the <strong>Live Form Tester</strong> or embedded pages, their inquiries will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredSubmissions.map((sub) => {
              // Extract primary sender name / email / subject
              const senderName =
                sub.data['your-name'] ||
                sub.data['applicant-name'] ||
                sub.data['survey-name'] ||
                sub.data['name'] ||
                'Anonymous';

              const senderEmail =
                sub.data['your-email'] ||
                sub.data['applicant-email'] ||
                sub.data['survey-email'] ||
                sub.data['email'] ||
                '';

              const subject =
                sub.data['your-subject'] ||
                sub.data['subject'] ||
                sub.generatedMail.subject ||
                'No Subject';

              return (
                <div
                  key={sub.id}
                  onClick={() => openDetail(sub)}
                  className={`p-4 sm:px-6 hover:bg-blue-50/40 transition-colors flex items-center gap-4 cursor-pointer ${
                    !sub.isRead ? 'bg-blue-50/20 font-medium' : ''
                  }`}
                >
                  {/* Star */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleStar(sub.id);
                    }}
                    className="text-slate-300 hover:text-amber-400 transition-colors p-1"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        sub.isStarred ? 'text-amber-400 fill-amber-400' : ''
                      }`}
                    />
                  </button>

                  {/* Unread indicator */}
                  <div className="w-2 h-2 rounded-full shrink-0">
                    {!sub.isRead && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                  </div>

                  {/* Sender Name & Email */}
                  <div className="w-48 shrink-0 truncate">
                    <div className="text-sm text-slate-900 truncate font-semibold">
                      {senderName}
                    </div>
                    {senderEmail && (
                      <div className="text-xs text-slate-400 truncate">{senderEmail}</div>
                    )}
                  </div>

                  {/* Subject & Preview */}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-slate-800 truncate">
                      <span className="font-medium">{subject}</span>
                      <span className="text-slate-400 font-normal ml-2">
                        — {sub.generatedMail.body.substring(0, 80)}...
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 flex items-center space-x-2 mt-0.5">
                      <span className="text-blue-600 font-medium">{sub.formTitle}</span>
                      {sub.files && sub.files.length > 0 && (
                        <>
                          <span>•</span>
                          <span className="inline-flex items-center text-slate-500">
                            <Paperclip className="w-3 h-3 mr-0.5" />
                            {sub.files.length} file(s)
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Timestamp & Actions */}
                  <div className="shrink-0 text-right text-xs text-slate-400 flex items-center space-x-3">
                    <span className="whitespace-nowrap">{sub.timestamp}</span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSubmission(sub.id);
                      }}
                      title="Delete Submission"
                      className="p-1.5 text-slate-300 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Submission Detail Modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 bg-blue-600 rounded text-[11px] font-semibold uppercase">
                    {selectedSubmission.formTitle}
                  </span>
                  <span className="text-xs text-slate-400">{selectedSubmission.timestamp}</span>
                </div>
                <h3 className="font-bold text-lg text-white mt-1">
                  {selectedSubmission.generatedMail.subject}
                </h3>
              </div>
              <button
                onClick={() => setSelectedSubmission(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Form Data Fields Table */}
              <div>
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Submitted Field Data
                </h4>
                <div className="bg-slate-50 rounded-lg border border-slate-200 overflow-hidden divide-y divide-slate-200">
                  {Object.entries(selectedSubmission.data).map(([key, val]) => (
                    <div key={key} className="px-4 py-2.5 flex flex-col sm:flex-row text-xs">
                      <span className="font-semibold text-slate-600 sm:w-48 shrink-0 font-mono">
                        [{key}]
                      </span>
                      <span className="text-slate-800 flex-1 whitespace-pre-wrap">
                        {Array.isArray(val)
                          ? val.join(', ')
                          : typeof val === 'boolean'
                          ? val
                            ? 'Yes'
                            : 'No'
                          : String(val || '—')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Attachments if any */}
              {selectedSubmission.files && selectedSubmission.files.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Attached Files
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedSubmission.files.map((file, idx) => (
                      <div
                        key={idx}
                        className="px-3 py-2 bg-slate-100 rounded-lg border border-slate-200 text-xs flex items-center space-x-2 text-slate-700"
                      >
                        <FileText className="w-4 h-4 text-blue-600" />
                        <span className="font-medium">{file.name}</span>
                        <span className="text-slate-400">({(file.size / 1024).toFixed(1)} KB)</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Generated Outbound Email */}
              <div>
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
                  <Mail className="w-4 h-4 text-blue-600" />
                  <span>Simulated Outbound Email Payload</span>
                </h4>
                <div className="bg-slate-950 text-slate-200 p-4 rounded-lg font-mono text-xs space-y-2 border border-slate-800">
                  <div className="text-slate-400">
                    <strong>To:</strong> {selectedSubmission.generatedMail.to}
                  </div>
                  <div className="text-slate-400">
                    <strong>From:</strong> {selectedSubmission.generatedMail.from}
                  </div>
                  <div className="text-slate-400">
                    <strong>Subject:</strong> {selectedSubmission.generatedMail.subject}
                  </div>
                  {selectedSubmission.generatedMail.headers && (
                    <div className="text-slate-400">
                      <strong>Headers:</strong> {selectedSubmission.generatedMail.headers}
                    </div>
                  )}
                  <div className="border-t border-slate-800 pt-2 text-emerald-400 whitespace-pre-wrap leading-relaxed">
                    {selectedSubmission.generatedMail.body}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-slate-50 px-6 py-3 border-t border-slate-200 flex justify-between items-center">
              <button
                type="button"
                onClick={() => {
                  onDeleteSubmission(selectedSubmission.id);
                  setSelectedSubmission(null);
                }}
                className="px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 rounded transition-colors"
              >
                Delete This Submission
              </button>
              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
