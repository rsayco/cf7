import { useState, useEffect } from 'react';
import { ContactForm, FormSubmission } from './types';
import { sampleForms, defaultMessages } from './data/defaultForms';
import { Header } from './components/Header';
import { FormsList } from './components/FormsList';
import { FormEditor } from './components/FormEditor';
import { LiveTesterView } from './components/LiveTesterView';
import { SubmissionsInbox } from './components/SubmissionsInbox';
import { CheatSheetModal } from './components/CheatSheetModal';

const STORAGE_KEY_FORMS = 'cf7_forms_v1';
const STORAGE_KEY_SUBMISSIONS = 'cf7_submissions_v1';

type WpAjaxResponse<T> = {
  success: boolean;
  data?: T;
};

type WpFormsLoadData = {
  forms: ContactForm[];
};

type WpFormSaveData = {
  form: ContactForm;
  message: string;
};

type WpDeleteData = {
  message: string;
};

function getWpConfig() {
  return window.wpCf7DesignerConfig;
}

function isWordPressRuntime() {
  const cfg = getWpConfig();
  return Boolean(cfg?.ajaxUrl && cfg?.nonce);
}

function isWordPressAdminRuntime() {
  const cfg = getWpConfig();
  return Boolean(cfg?.ajaxUrl && cfg?.nonce && cfg?.isAdmin === 1);
}

async function postWordPressAjax<T>(action: string, payload: Record<string, string>) {
  const cfg = getWpConfig();
  if (!cfg) {
    throw new Error('WordPress configuration is missing.');
  }

  const formData = new FormData();
  formData.append('action', action);
  formData.append('security', cfg.nonce);

  Object.entries(payload).forEach(([key, value]) => {
    formData.append(key, value);
  });

  const response = await fetch(cfg.ajaxUrl, {
    method: 'POST',
    credentials: 'same-origin',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`WordPress request failed with status ${response.status}`);
  }

  return (await response.json()) as WpAjaxResponse<T>;
}

export function App() {
  const [forms, setForms] = useState<ContactForm[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_FORMS);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load forms from localStorage', e);
    }
    return sampleForms;
  });

  const [submissions, setSubmissions] = useState<FormSubmission[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SUBMISSIONS);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load submissions from localStorage', e);
    }
    // Pre-populate with one sample submission for instant feedback
    return [
      {
        id: 'sub-sample-1',
        formId: 'cf7-1',
        formTitle: 'Standard Contact Form',
        timestamp: '2026-08-28 15:42:10',
        status: 'success',
        data: {
          'your-name': 'Sarah Jenkins',
          'your-email': 'sarah.j@example.com',
          'your-subject': 'Project Consultation Inquiry',
          'your-message': 'Hello team! We are looking to migrate our forms infrastructure and would love to discuss custom solutions.',
          'your-consent': true
        },
        files: [],
        generatedMail: {
          to: 'admin@example.com',
          from: 'wordpress@example.com',
          subject: 'Contact Form 7: "Project Consultation Inquiry"',
          headers: 'Reply-To: sarah.j@example.com',
          body: `From: Sarah Jenkins <sarah.j@example.com>\nSubject: Project Consultation Inquiry\n\nMessage Body:\nHello team! We are looking to migrate our forms infrastructure and would love to discuss custom solutions.\n\n-- \nThis e-mail was sent from a contact form on Contact Form 7 Local`,
          attachments: []
        },
        isRead: false,
        isStarred: true
      }
    ];
  });

  const [activeTab, setActiveTab] = useState<'forms' | 'editor' | 'preview' | 'inbox' | 'cheatsheet'>('forms');
  const [selectedFormId, setSelectedFormId] = useState<string>(forms[0]?.id || 'cf7-1');

  useEffect(() => {
    if (!isWordPressAdminRuntime()) {
      return;
    }

    let cancelled = false;

    const loadFormsFromWordPress = async () => {
      try {
        const result = await postWordPressAjax<WpFormsLoadData>('cf7_load_forms', {});
        if (!result.success || !result.data || !Array.isArray(result.data.forms) || cancelled) {
          return;
        }

        if (result.data.forms.length === 0) {
          return;
        }

        setForms(result.data.forms);
        setSelectedFormId((current) => {
          const exists = result.data!.forms.some((f) => f.id === current);
          return exists ? current : result.data!.forms[0].id;
        });
      } catch (e) {
        console.error('Failed to load forms from WordPress', e);
      }
    };

    void loadFormsFromWordPress();

    return () => {
      cancelled = true;
    };
  }, []);

  // Save to local storage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FORMS, JSON.stringify(forms));
    } catch (e) {
      console.error('Failed to persist forms', e);
    }
  }, [forms]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SUBMISSIONS, JSON.stringify(submissions));
    } catch (e) {
      console.error('Failed to persist submissions', e);
    }
  }, [submissions]);

  const activeForm = forms.find((f) => f.id === selectedFormId) || forms[0];

  const handleNewForm = () => {
    const newShortcodeId = Math.floor(100 + Math.random() * 900).toString();
    const newForm: ContactForm = {
      id: `cf7-${Date.now()}`,
      title: `Untitled Form ${forms.length + 1}`,
      slug: `untitled-form-${forms.length + 1}`,
      shortcodeId: newShortcodeId,
      status: 'published',
      updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      formContent: `<label> Your name
    [text* your-name placeholder "Your Name"] </label>

<label> Your email
    [email* your-email placeholder "your.email@example.com"] </label>

<label> Subject
    [text* your-subject placeholder "Subject"] </label>

<label> Your message (optional)
    [textarea your-message 40x5 placeholder "Your Message..."] </label>

[submit "Submit"]`,
      mail: {
        active: true,
        recipient: 'admin@example.com',
        sender: 'wordpress@example.com',
        subject: 'Contact Form 7: "[your-subject]"',
        additionalHeaders: 'Reply-To: [your-email]',
        body: `From: [your-name] <[your-email]>\nSubject: [your-subject]\n\nMessage Body:\n[your-message]\n\n--\nSent from Contact Form 7`,
        attachments: '',
        useHtml: false,
        excludeBlank: true,
      },
      messages: { ...defaultMessages },
      additionalSettings: '',
    };

    setForms((prev) => [newForm, ...prev]);
    setSelectedFormId(newForm.id);
    setActiveTab('editor');
  };

  const handleDuplicateForm = (formId: string) => {
    const target = forms.find((f) => f.id === formId);
    if (!target) return;

    const newShortcodeId = Math.floor(100 + Math.random() * 900).toString();
    const duplicated: ContactForm = {
      ...target,
      id: `cf7-${Date.now()}`,
      title: `${target.title} (Copy)`,
      shortcodeId: newShortcodeId,
      updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
    };

    setForms((prev) => [duplicated, ...prev]);
  };

  const handleDeleteForm = (formId: string) => {
    if (forms.length <= 1) return;
    setForms((prev) => prev.filter((f) => f.id !== formId));
    if (selectedFormId === formId) {
      const remaining = forms.filter((f) => f.id !== formId);
      if (remaining.length > 0) {
        setSelectedFormId(remaining[0].id);
      }
    }

    if (isWordPressAdminRuntime()) {
      void postWordPressAjax<WpDeleteData>('cf7_delete_form', { id: formId }).catch((e) => {
        console.error('Failed to delete form from WordPress', e);
      });
    }
  };

  const handleSaveForm = (updated: ContactForm) => {
    if (isWordPressAdminRuntime()) {
      void postWordPressAjax<WpFormSaveData>('cf7_save_form', {
        form: JSON.stringify(updated),
      })
        .then((result) => {
          if (!result.success || !result.data?.form) {
            return;
          }

          setForms((prev) => {
            const exists = prev.some((f) => f.id === result.data!.form.id);
            if (exists) {
              return prev.map((f) => (f.id === result.data!.form.id ? result.data!.form : f));
            }
            return [result.data!.form, ...prev];
          });
        })
        .catch((e) => {
          console.error('Failed to save form to WordPress', e);
          setForms((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
        });

      return;
    }

    setForms((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
  };

  const handleSubmissionCreated = (sub: FormSubmission) => {
    setSubmissions((prev) => [sub, ...prev]);
  };

  const handleToggleStar = (submissionId: string) => {
    setSubmissions((prev) =>
      prev.map((s) => (s.id === submissionId ? { ...s, isStarred: !s.isStarred } : s))
    );
  };

  const handleToggleRead = (submissionId: string) => {
    setSubmissions((prev) =>
      prev.map((s) => (s.id === submissionId ? { ...s, isRead: !s.isRead } : s))
    );
  };

  const handleDeleteSubmission = (submissionId: string) => {
    setSubmissions((prev) => prev.filter((s) => s.id !== submissionId));
  };

  const handleClearAllSubmissions = () => {
    setSubmissions([]);
  };

  const unreadCount = submissions.filter((s) => !s.isRead).length;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col selection:bg-blue-600 selection:text-white">
      {/* Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onNewForm={handleNewForm}
        submissionCount={submissions.length}
        unreadCount={unreadCount}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'forms' && (
          <FormsList
            forms={forms}
            submissions={submissions}
            onSelectFormForEdit={(form) => {
              setSelectedFormId(form.id);
              setActiveTab('editor');
            }}
            onSelectFormForPreview={(form) => {
              setSelectedFormId(form.id);
              setActiveTab('preview');
            }}
            onNewForm={handleNewForm}
            onDuplicateForm={handleDuplicateForm}
            onDeleteForm={handleDeleteForm}
          />
        )}

        {activeTab === 'editor' && activeForm && (
          <FormEditor
            form={activeForm}
            onSaveForm={handleSaveForm}
            onTestForm={(form) => {
              setSelectedFormId(form.id);
              setActiveTab('preview');
            }}
            onSubmissionCreated={handleSubmissionCreated}
            onDeleteForm={(id) => {
              handleDeleteForm(id);
              setActiveTab('forms');
            }}
          />
        )}

        {activeTab === 'preview' && (
          <LiveTesterView
            forms={forms}
            selectedFormId={selectedFormId}
            onSelectFormId={(id) => setSelectedFormId(id)}
            onSubmissionCreated={handleSubmissionCreated}
            submissions={submissions}
          />
        )}

        {activeTab === 'inbox' && (
          <SubmissionsInbox
            submissions={submissions}
            forms={forms}
            onToggleStar={handleToggleStar}
            onToggleRead={handleToggleRead}
            onDeleteSubmission={handleDeleteSubmission}
            onClearAll={handleClearAllSubmissions}
          />
        )}

        {activeTab === 'cheatsheet' && <CheatSheetModal />}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>Contact Form 7 • Just another contact form plugin. Simple but flexible.</p>
          <div className="flex items-center space-x-4 text-slate-400">
            <span>GPLv2 Licensed</span>
            <span>•</span>
            <span>Rock Lobster Inc.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
