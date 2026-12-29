import { useId, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent, type MouseEvent } from 'react';
import { CONTACT_LIMITS, validateContact, type ContactErrors, type ContactFields } from '../../config/contact';
import { LINKS } from '../../config/profile';
import FoldSend from './FoldSend';

const EMPTY: ContactFields = { name: '', email: '', message: '' };
const ORDER: (keyof ContactFields)[] = ['name', 'email', 'message'];

/** A mailto link to Charan with the visitor's details as the subject and body. */
function mailtoFor({ name, email, message }: ContactFields) {
  const subject = `Portfolio message from ${name}`;
  const body = `${message}\r\n\r\n${name}\r\n${email}`;
  return `mailto:${LINKS.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Name, email and message, with visible labels and inline errors. Errors show
 * once a field has been left, and for every field on a send attempt (focus
 * moves to the first wrong one). Send opens the visitor's own email app with
 * a message to Charan already written from these details; they send it from
 * there. The form keeps what they typed, in case no email app opens. The
 * button is the React Bits FoldSend.
 */
export function ContactForm() {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [fields, setFields] = useState<ContactFields>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<keyof ContactFields, boolean>>>({});
  const [opened, setOpened] = useState(false);

  const errors: ContactErrors = validateContact(fields);
  const shown = (key: keyof ContactFields) => (touched[key] ? errors[key] : undefined);

  const change = (key: keyof ContactFields) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFields((current) => ({ ...current, [key]: event.target.value }));
    setOpened(false);
  };
  const leave = (key: keyof ContactFields) => () => {
    if (fields[key]) setTouched((current) => ({ ...current, [key]: true }));
  };

  /** Runs before FoldSend's own click: an invalid form never starts the send animation. */
  const checkBeforeSend = (event: MouseEvent) => {
    const current = validateContact(fields);
    const first = ORDER.find((key) => current[key]);
    if (!first) return;
    event.stopPropagation();
    setTouched({ name: true, email: true, message: true });
    formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  // Once the paper plane has flown off, hand the message to the email app.
  const openMail = () => {
    window.location.href = mailtoFor({
      name: fields.name.trim(),
      email: fields.email.trim(),
      message: fields.message.trim(),
    });
    setOpened(true);
  };

  // No submit button (FoldSend is a plain button), so Enter in a one-line
  // field is turned into a press of the send button.
  const submitOnEnter = (event: KeyboardEvent<HTMLFormElement>) => {
    const target = event.target as HTMLElement;
    if (event.key !== 'Enter' || target.tagName !== 'INPUT' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    formRef.current?.querySelector<HTMLButtonElement>('.fold-send')?.click();
  };
  const block = (event: FormEvent) => event.preventDefault();

  const field = (key: 'name' | 'email', label: string, type: string, autoComplete: string, max: number) => {
    const error = shown(key);
    return (
      <div className="contact-form__field" data-invalid={error ? true : undefined}>
        <label className="contact-form__label" htmlFor={`${id}-${key}`}>
          {label}
        </label>
        <input
          id={`${id}-${key}`}
          className="contact-form__input"
          name={key}
          type={type}
          autoComplete={autoComplete}
          maxLength={max}
          required
          value={fields[key]}
          onChange={change(key)}
          onBlur={leave(key)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-${key}-error` : undefined}
        />
        {error && (
          <p id={`${id}-${key}-error`} className="contact-form__error">
            {error}
          </p>
        )}
      </div>
    );
  };

  const messageError = shown('message');

  return (
    <form
      ref={formRef}
      className="contact-form"
      noValidate
      onSubmit={block}
      onKeyDown={submitOnEnter}
      aria-label="Contact form"
    >
      {field('name', 'Name', 'text', 'name', CONTACT_LIMITS.name.max)}
      {field('email', 'Email', 'email', 'email', CONTACT_LIMITS.email.max)}

      <div className="contact-form__field" data-invalid={messageError ? true : undefined}>
        <label className="contact-form__label" htmlFor={`${id}-message`}>
          Message
        </label>
        <textarea
          id={`${id}-message`}
          className="contact-form__input contact-form__input--message"
          name="message"
          rows={4}
          maxLength={CONTACT_LIMITS.message.max}
          required
          value={fields.message}
          onChange={change('message')}
          onBlur={leave('message')}
          aria-invalid={messageError ? true : undefined}
          aria-describedby={messageError ? `${id}-message-error` : undefined}
        />
        {messageError && (
          <p id={`${id}-message-error`} className="contact-form__error">
            {messageError}
          </p>
        )}
      </div>

      <div className="contact-form__actions" onClickCapture={checkBeforeSend}>
        <FoldSend
          onSuccess={openMail}
          label="Send message"
          pendingLabel="Opening your email"
          successLabel="Opening mail"
          background="#ff4b0b"
          color="#080505"
          successColor="#080505"
          width={196}
          height={52}
          radius={26}
        />
        <p className="contact-form__status" aria-live="polite">
          {opened && (
            <>
              Your email app should open with the message ready. Press send there. Nothing opened? Write to{' '}
              <a href={`mailto:${LINKS.email}`}>{LINKS.email}</a>.
            </>
          )}
        </p>
      </div>
    </form>
  );
}
