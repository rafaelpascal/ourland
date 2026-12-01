export interface ContactMessageForm {
  fname: string;
  lname: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export type ContactMessageErrors = Partial<Record<keyof ContactMessageForm, string>>;

export const CONTACT_MESSAGE_SUBJECTS = [
  'Join the Movement',
  'Share Information / Report',
  'Media Enquiry',
  'Partnership & Collaboration',
  'General Enquiry',
] as const;

export function normalizeContactMessage(form: ContactMessageForm): ContactMessageForm {
  return {
    fname: form.fname.trim(),
    lname: form.lname.trim(),
    email: form.email.trim().toLowerCase(),
    phone: form.phone.trim(),
    subject: form.subject.trim(),
    message: form.message.trim(),
  };
}

export function validateContactMessage(form: ContactMessageForm): ContactMessageErrors {
  const errors: ContactMessageErrors = {};
  const namePattern = /^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u;

  for (const field of ['fname', 'lname'] as const) {
    if (form[field].length > 100 || !namePattern.test(form[field])) {
      errors[field] = 'Enter a valid name using letters, spaces, apostrophes or hyphens (up to 100 characters).';
    }
  }
  if (form.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    errors.email = 'Enter a valid email address (up to 254 characters).';
  }
  if (form.phone.length > 30 || !/^[+0-9\s()-]*$/.test(form.phone)) {
    errors.phone = 'Enter a valid phone number or leave this field blank.';
  }
  if (!(CONTACT_MESSAGE_SUBJECTS as readonly string[]).includes(form.subject)) {
    errors.subject = 'Please select a topic.';
  }
  if (form.message.length > 5000 || !/\S/.test(form.message)) {
    errors.message = 'Enter a message of up to 5,000 characters.';
  }
  return errors;
}

export class ContactMessageError extends Error {
  readonly fields: ContactMessageErrors;

  constructor(message: string, fields: ContactMessageErrors = {}) {
    super(message);
    this.fields = fields;
  }
}

export async function submitContactMessage(form: ContactMessageForm): Promise<string> {
  const baseUrl = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/contact-messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new ContactMessageError('Unable to reach the server. Please check your connection and try again.');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const fields: ContactMessageErrors = {};
    if (response.status === 400 && data?.errors && typeof data.errors === 'object') {
      for (const field of Object.keys(form) as (keyof ContactMessageForm)[]) {
        if (typeof data.errors[field] === 'string') fields[field] = data.errors[field];
      }
    }
    throw new ContactMessageError(
      response.status === 400 ? 'Please correct the highlighted fields.' : 'Your message could not be sent. Please try again.',
      fields,
    );
  }
  if (typeof data?.referenceId !== 'string' || !data.referenceId) {
    throw new ContactMessageError('The server returned an unexpected response. Please contact support.');
  }
  return data.referenceId;
}
