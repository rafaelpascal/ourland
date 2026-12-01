export interface FormState {
  firstName: string;
  lastName: string;
  nyscCertNo: string;
  votersCardNo: string;
  stateOfResidence: string;
  email: string;
  whatsapp: string;
}

export type FormErrors = Partial<Record<keyof FormState, string>>;

export const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue',
  'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu',
  'FCT - Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina',
  'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo',
  'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara',
];

export function normalizeRegistration(form: FormState): FormState {
  return {
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    nyscCertNo: form.nyscCertNo.trim(),
    votersCardNo: form.votersCardNo.trim(),
    stateOfResidence: form.stateOfResidence.trim(),
    email: form.email.trim().toLowerCase(),
    whatsapp: form.whatsapp.replace(/[\s()-]/g, ''),
  };
}

export function validateRegistration(form: FormState): FormErrors {
  const errors: FormErrors = {};
  for (const field of ['firstName', 'lastName'] as const) {
    if (!/^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u.test(form[field]) || form[field].length > 100) {
      errors[field] = 'Enter a name of up to 100 characters using letters, spaces, apostrophes or hyphens.';
    }
  }
  for (const field of ['nyscCertNo', 'votersCardNo'] as const) {
    if (!/^[A-Za-z0-9][A-Za-z0-9 /-]{0,49}$/.test(form[field])) {
      errors[field] = 'Enter a certificate/card number of up to 50 characters using letters, numbers, spaces, slashes or hyphens.';
    }
  }
  if (!NIGERIAN_STATES.includes(form.stateOfResidence)) {
    errors.stateOfResidence = 'Please select a valid Nigerian state.';
  }
  if (form.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    errors.email = 'Enter a valid email address (up to 254 characters).';
  }
  if (!/^(?:\+?234|0)[789][01]\d{8}$/.test(form.whatsapp)) {
    errors.whatsapp = 'Enter a valid Nigerian phone number.';
  }
  return errors;
}

export class RegistrationError extends Error {
  readonly fields: FormErrors;

  constructor(message: string, fields: FormErrors = {}) {
    super(message);
    this.fields = fields;
  }
}

export async function submitRegistration(form: FormState): Promise<string> {
  const baseUrl = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new RegistrationError('Unable to reach the server. Please check your connection and try again.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const fields: FormErrors = {};
    if (response.status === 400 && data?.errors && typeof data.errors === 'object') {
      for (const field of Object.keys(form) as (keyof FormState)[]) {
        if (typeof data.errors[field] === 'string') fields[field] = data.errors[field];
      }
    }
    throw new RegistrationError(
      response.status === 400 ? 'Please correct the highlighted fields.' : 'Your submission could not be saved. Please try again.',
      fields,
    );
  }
  if (typeof data?.referenceId !== 'string' || !data.referenceId) {
    throw new RegistrationError('The server returned an unexpected response. Please contact support before submitting again.');
  }
  return data.referenceId;
}
