import { ContactForm, FormMessages } from '../types';

export const defaultMessages: FormMessages = {
  mailSentOk: "Thank you for your message. It has been sent.",
  mailSentNg: "There was an error trying to send your message. Please try again later.",
  validationError: "One or more fields have an error. Please check and try again.",
  spamDetected: "There was an error trying to send your message. Please try again later.",
  acceptanceMissing: "You must accept the terms and conditions before sending your message.",
  invalidRequired: "The field is required.",
  invalidTooLong: "The field is too long.",
  invalidTooShort: "The field is too short.",
  dateTooEarly: "The date is before the earliest date allowed.",
  dateTooLate: "The date is after the latest date allowed.",
  uploadFailed: "There was an unknown error uploading the file.",
  uploadFileTypeError: "You are not allowed to upload files of this type.",
  uploadFileTooLarge: "The uploaded file is too large.",
  quizAnswerWrong: "The answer to the quiz is incorrect.",
  numberTooSmall: "The number is smaller than the minimum allowed.",
  numberTooLarge: "The number is larger than the maximum allowed."
};

export const sampleForms: ContactForm[] = [
  {
    id: 'cf7-1',
    title: 'Standard Contact Form',
    slug: 'standard-contact-form',
    shortcodeId: '101',
    status: 'published',
    updatedAt: '2026-08-28 14:30',
    formContent: `<label> Your name
    [text* your-name autocomplete:name placeholder "John Doe"] </label>

<label> Your email
    [email* your-email autocomplete:email placeholder "john@example.com"] </label>

<label> Subject
    [text* your-subject placeholder "Inquiry about services"] </label>

<label> Your message (optional)
    [textarea your-message 40x5 placeholder "Write your message here..."] </label>

<label>
    [acceptance your-consent] I agree to the terms and privacy policy. [/acceptance]
</label>

[submit "Submit Message"]`,
    mail: {
      active: true,
      recipient: 'admin@example.com',
      sender: 'wordpress@example.com',
      subject: 'Contact Form 7: "[your-subject]"',
      additionalHeaders: 'Reply-To: [your-email]',
      body: `From: [your-name] <[your-email]>
Subject: [your-subject]

Message Body:
[your-message]

-- 
This e-mail was sent from a contact form on Contact Form 7 Local`,
      attachments: '',
      useHtml: false,
      excludeBlank: true,
    },
    mail2: {
      active: true,
      recipient: '[your-email]',
      sender: 'support@example.com',
      subject: 'We received your message: "[your-subject]"',
      additionalHeaders: 'Reply-To: support@example.com',
      body: `Hi [your-name],

Thank you for reaching out to us! We have received your message regarding "[your-subject]". Our team will get back to you within 24-48 business hours.

Here is a copy of what you submitted:
------------------------------------
[your-message]

Warm regards,
The Support Team`,
      attachments: '',
      useHtml: false,
      excludeBlank: true,
    },
    messages: { ...defaultMessages },
    additionalSettings: `subscribers_only: false\ndemo_mode: off`
  },
  {
    id: 'cf7-2',
    title: 'Job Application Form',
    slug: 'job-application-form',
    shortcodeId: '102',
    status: 'published',
    updatedAt: '2026-08-27 10:15',
    formContent: `<label> Full Legal Name
    [text* applicant-name placeholder "Jane Doe"] </label>

<label> Email Address
    [email* applicant-email placeholder "jane@work.com"] </label>

<label> Phone Number
    [tel* applicant-phone placeholder "+1 (555) 000-1234"] </label>

<label> Position Applied For
    [select* applicant-position include_blank "Senior Frontend Engineer" "Fullstack Developer" "Product Designer" "DevOps Specialist" "Customer Success Manager"] </label>

<label> Years of Relevant Experience
    [number* applicant-exp min:0 max:40 step:1 placeholder "e.g. 5"] </label>

<label> Portfolio or GitHub URL
    [url applicant-portfolio placeholder "https://github.com/username"] </label>

<label> Resume / CV (PDF or DOCX max 5MB)
    [file* applicant-resume filetypes:pdf|docx limit:5mb] </label>

<label> Cover Letter / Introduction
    [textarea applicant-notes 40x4 placeholder "Tell us why you are a great fit..."] </label>

<label>
    [acceptance consent-background] I certify that all information provided is accurate and consent to verification. [/acceptance]
</label>

[submit "Submit Application"]`,
    mail: {
      active: true,
      recipient: 'careers@example.com',
      sender: 'recruiting@example.com',
      subject: 'New Application: [applicant-name] for [applicant-position]',
      additionalHeaders: 'Reply-To: [applicant-email]',
      body: `New candidate application received:

Candidate: [applicant-name]
Email: [applicant-email]
Phone: [applicant-phone]
Position: [applicant-position]
Experience: [applicant-exp] years
Portfolio: [applicant-portfolio]

Cover Letter:
[applicant-notes]

Attached Resume: [applicant-resume]`,
      attachments: '[applicant-resume]',
      useHtml: false,
      excludeBlank: false,
    },
    messages: { ...defaultMessages },
    additionalSettings: `subscribers_only: false`
  },
  {
    id: 'cf7-3',
    title: 'Customer Satisfaction & Quiz Feedback',
    slug: 'customer-satisfaction-survey',
    shortcodeId: '103',
    status: 'published',
    updatedAt: '2026-08-25 18:40',
    formContent: `<label> Your Name
    [text* survey-name placeholder "Customer Name"] </label>

<label> Email
    [email* survey-email placeholder "client@example.com"] </label>

<label> How would you rate your recent experience?
    [radio survey-rating default:3 "1 - Poor" "2 - Fair" "3 - Good" "4 - Very Good" "5 - Exceptional"] </label>

<label> Which services did you use?
    [checkbox survey-services "Web Development" "UI/UX Design" "Consulting Support" "Cloud Migration"] </label>

<label> Detailed Comments or Suggestions
    [textarea survey-comments 40x4 placeholder "What did you like most? What can we improve?"] </label>

<label> Anti-Spam Security Quiz: What is 7 + 5?
    [quiz survey-quiz "What is 7 + 5?|12" "What is the capital of Japan?|Tokyo"] </label>

[submit "Send Feedback"]`,
    mail: {
      active: true,
      recipient: 'feedback@example.com',
      sender: 'system@example.com',
      subject: 'Customer Feedback from [survey-name] (Rating: [survey-rating])',
      additionalHeaders: 'Reply-To: [survey-email]',
      body: `Customer Feedback Received:
Name: [survey-name]
Email: [survey-email]
Rating: [survey-rating]
Services Used: [survey-services]

Comments:
[survey-comments]`,
      attachments: '',
      useHtml: false,
      excludeBlank: true,
    },
    messages: { ...defaultMessages },
    additionalSettings: ``
  },
  {
    id: 'cf7-4',
    title: 'Conditional Fields Demo',
    slug: 'conditional-fields-demo',
    shortcodeId: '104',
    status: 'published',
    updatedAt: '2026-08-28 15:00',
    formContent: `<label> What is your primary industry?
    [select* industries include_blank "Technology" "Healthcare" "Education" "Other"] </label>

[group group-tech]
  <label> What type of technology?
      [text tech-type placeholder "e.g. Software, Hardware"] </label>
[/group]

[group group-health]
  <label> Healthcare Sector
      [select health-sector include_blank "Hospital" "Clinic" "Pharmacy" "Other"] </label>
[/group]

[group group-other]
  <label> Please specify your industry
      [text other-industry placeholder "Enter industry name"] </label>
[/group]

<label> Do you want to subscribe to our newsletter?
    [radio subscribe default:2 "Yes" "No"] </label>

[group group-newsletter]
  <label> Email Address
      [email* your-email placeholder "john@example.com"] </label>
[/group]

[submit "Send"]`,
    mail: {
      active: true,
      recipient: 'admin@example.com',
      sender: 'system@example.com',
      subject: 'Conditional Form Submission',
      additionalHeaders: '',
      body: `Industry: [industries]
Tech Type: [tech-type]
Health Sector: [health-sector]
Other Industry: [other-industry]
Subscribe: [subscribe]
Email: [your-email]`,
      attachments: '',
      useHtml: false,
      excludeBlank: true,
    },
    messages: { ...defaultMessages },
    additionalSettings: `show [group-tech] if [industries] equals "Technology"
show [group-health] if [industries] equals "Healthcare"
show [group-other] if [industries] equals "Other"
show [group-newsletter] if [subscribe] equals "Yes"`
  }
];
