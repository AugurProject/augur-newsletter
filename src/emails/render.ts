import { render } from '@react-email/render';
import { marked } from 'marked';
import { createElement } from 'react';
import { Confirm, type ConfirmProps } from './Confirm';
import { Newsletter, type NewsletterProps } from './Newsletter';
import { env } from '../env';

const logoUrl = () => `${env().MANAGER_URL}/brand/horizontal-color.png`;

export async function renderNewsletter(props: Omit<NewsletterProps, 'bodyHtml'> & { bodyMarkdown: string }) {
  const bodyHtml = await marked.parse(props.bodyMarkdown, { async: true });
  const element = createElement(Newsletter, { logoUrl: logoUrl(), ...props, bodyHtml });
  return { html: await render(element), text: await render(element, { plainText: true }) };
}

export async function renderConfirm(props: ConfirmProps) {
  const element = createElement(Confirm, { logoUrl: logoUrl(), ...props });
  return { html: await render(element), text: await render(element, { plainText: true }) };
}
