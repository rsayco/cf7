import { ContactForm, FormSubmission } from '../types';

export function simulateMailDispatch(
  form: ContactForm,
  formData: Record<string, any>,
  files?: Array<{ name: string; size: number; type: string }>
): FormSubmission {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().split(' ')[0];

  // Helper to replace mail tags
  const replaceTags = (template: string): string => {
    let result = template;

    // Special mail tags
    result = result.replace(/\[_remote_ip\]/g, '127.0.0.1');
    result = result.replace(/\[_user_agent\]/g, navigator.userAgent || 'Mozilla/5.0');
    result = result.replace(/\[_url\]/g, window.location.href);
    result = result.replace(/\[_date\]/g, dateStr);
    result = result.replace(/\[_time\]/g, timeStr);
    result = result.replace(/\[_post_title\]/g, form.title);
    result = result.replace(/\[_post_url\]/g, window.location.href);

    // Form field tags
    Object.keys(formData).forEach(key => {
      let val = formData[key];
      if (Array.isArray(val)) {
        val = val.join(', ');
      } else if (val === true) {
        val = 'Yes';
      } else if (val === false || val === undefined || val === null) {
        val = '';
      } else {
        val = String(val);
      }

      const regex = new RegExp(`\\[${key}\\]`, 'g');
      result = result.replace(regex, val);
    });

    // Replace any remaining unpopulated [tag-name]
    result = result.replace(/\[([a-zA-Z0-9_-]+)\]/g, '');

    // Handle exclude blank lines if configured
    if (form.mail.excludeBlank) {
      result = result
        .split('\n')
        .filter(line => {
          const trimmed = line.trim();
          if (trimmed.endsWith(':') || trimmed.endsWith(': ') || trimmed === '') {
            return false;
          }
          return true;
        })
        .join('\n');
    }

    return result;
  };

  const mailSubject = replaceTags(form.mail.subject || `Inquiry from ${form.title}`);
  const mailTo = replaceTags(form.mail.recipient || 'admin@example.com');
  const mailFrom = replaceTags(form.mail.sender || 'wordpress@example.com');
  const mailHeaders = replaceTags(form.mail.additionalHeaders || '');
  const mailBody = replaceTags(form.mail.body || '');

  const submission: FormSubmission = {
    id: 'sub-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    formId: form.id,
    formTitle: form.title,
    timestamp: new Date().toLocaleString(),
    status: 'success',
    data: formData,
    files: files || [],
    generatedMail: {
      to: mailTo,
      from: mailFrom,
      subject: mailSubject,
      headers: mailHeaders,
      body: mailBody,
      attachments: files ? files.map(f => f.name) : []
    },
    isRead: false,
    isStarred: false
  };

  return submission;
}
