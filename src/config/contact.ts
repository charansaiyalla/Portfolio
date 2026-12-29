/**
 * Contact section copy and form rules. The form opens the visitor's email
 * app with the message written out, so the message is kept short enough for
 * a mailto link.
 */

export const CONTACT = {
  label: '05 / CONTACT',
  heading: "Let's work together",
  lead: 'Have a project, a role or an idea in mind? Write it here and it opens in your email app, ready to send.',

  /** Text alternative for the 3D card and its static image. */
  cardAlt:
    "ID card on an orange lanyard. Front: Developer Pass number 0001, with a portrait of Charan Sai Yalla and his name. Back: Let's work together. Have a project, a role or an idea? Send a message from this page.",
} as const;

export const CONTACT_LIMITS = {
  name: { min: 2, max: 100 },
  email: { max: 254 },
  message: { min: 10, max: 1000 },
} as const;

export interface ContactFields {
  name: string;
  email: string;
  message: string;
}

export type ContactErrors = Partial<Record<keyof ContactFields, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Checks the three fields; returns a message for each one that is wrong. */
export function validateContact(fields: ContactFields): ContactErrors {
  const errors: ContactErrors = {};
  const name = fields.name.trim();
  const email = fields.email.trim();
  const message = fields.message.trim();
  const { name: n, email: e, message: m } = CONTACT_LIMITS;

  if (!name) errors.name = 'Please enter your name.';
  else if (name.length < n.min) errors.name = `Your name needs at least ${n.min} characters.`;
  else if (name.length > n.max) errors.name = `Please keep your name under ${n.max} characters.`;

  if (!email) errors.email = 'Please enter your email address.';
  else if (email.length > e.max || !EMAIL_PATTERN.test(email))
    errors.email = 'Please enter a valid email address, like name@example.com.';

  if (!message) errors.message = 'Please write a message.';
  else if (message.length < m.min) errors.message = `Your message needs at least ${m.min} characters.`;
  else if (message.length > m.max) errors.message = `Please keep your message under ${m.max} characters.`;

  return errors;
}
