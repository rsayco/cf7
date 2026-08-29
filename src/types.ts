export interface MailConfig {
  active: boolean;
  recipient: string;
  sender: string;
  subject: string;
  additionalHeaders: string;
  body: string;
  attachments: string;
  useHtml: boolean;
  excludeBlank: boolean;
}

export interface FormMessages {
  mailSentOk: string;
  mailSentNg: string;
  validationError: string;
  spamDetected: string;
  acceptanceMissing: string;
  invalidRequired: string;
  invalidTooLong: string;
  invalidTooShort: string;
  dateTooEarly: string;
  dateTooLate: string;
  uploadFailed: string;
  uploadFileTypeError: string;
  uploadFileTooLarge: string;
  quizAnswerWrong: string;
  numberTooSmall: string;
  numberTooLarge: string;
}

export interface ContactForm {
  id: string;
  title: string;
  slug: string;
  shortcodeId: string;
  status: 'published' | 'draft';
  updatedAt: string;
  formContent: string;
  mail: MailConfig;
  mail2?: MailConfig;
  messages: FormMessages;
  additionalSettings: string;
}

export interface FormSubmission {
  id: string;
  formId: string;
  formTitle: string;
  timestamp: string;
  status: 'success' | 'spam' | 'failed';
  data: Record<string, any>;
  files?: Array<{ name: string; size: number; type: string }>;
  generatedMail: {
    to: string;
    from: string;
    subject: string;
    headers: string;
    body: string;
    attachments: string[];
  };
  isRead: boolean;
  isStarred: boolean;
}

export type TagType =
  | 'text'
  | 'email'
  | 'url'
  | 'tel'
  | 'number'
  | 'date'
  | 'textarea'
  | 'select'
  | 'checkbox'
  | 'radio'
  | 'acceptance'
  | 'quiz'
  | 'file'
  | 'submit'
  | 'group';

export interface ParsedTag {
  raw: string;
  type: TagType;
  isRequired: boolean;
  name: string;
  options: string[];
  values: string[];
  classes: string[];
  idAttr?: string;
  placeholder?: string;
  defaultValue?: string;
  min?: number | string;
  max?: number | string;
  step?: number;
  rows?: number;
  cols?: number;
  filetypes?: string[];
  limitBytes?: number;
  quizPairs?: Array<{ question: string; answer: string }>;
  isExclusive?: boolean;
  contentInside?: string; // for [acceptance] content [/acceptance] or [group] inner
  groupName?: string;
}
