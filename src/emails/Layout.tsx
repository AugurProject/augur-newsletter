import { Body, Container, Head, Html, Img, Link, Preview, Section, Text } from '@react-email/components';
import type { ReactNode } from 'react';

/** Light palette only: many inboxes force their own dark mode, and Deep green on White stays readable. */
export const palette = { ink: '#0e0e21', muted: '#4a4b61', line: '#e0e0e7', paper: '#f5f5f8', deep: '#095e42', white: '#ffffff' };
export const fonts = {
  heading: "Sora, 'Helvetica Neue', Arial, sans-serif",
  body: "'Schibsted Grotesk', 'Helvetica Neue', Arial, sans-serif",
};

type Props = {
  preview: string;
  children: ReactNode;
  /** Footer lines under the body; links are passed in so each email decides what it offers. */
  footer: ReactNode;
  /** A PNG served by the manager (SVG doesn't show in many mail apps). Text wordmark when absent. */
  logoUrl?: string;
};

export function Layout({ preview, children, footer, logoUrl }: Props) {
  return (
    <Html lang="en">
      <Head />
      {preview ? <Preview>{preview}</Preview> : null}
      <Body style={{ margin: 0, padding: '24px 0', background: palette.paper, color: palette.ink }}>
        <Container style={{ maxWidth: 600, background: palette.white, border: `1px solid ${palette.line}` }}>
          <Section style={{ padding: '32px 32px 24px', borderBottom: `1px solid ${palette.line}` }}>
            {logoUrl
              ? <Img src={logoUrl} alt="Augur" width={150} height={50} style={{ display: 'block', width: 150, height: 'auto' }} />
              : <Text style={{ margin: 0, font: `600 24px/30px ${fonts.heading}`, color: palette.ink }}>Augur</Text>}
          </Section>
          <Section style={{ padding: 32 }}>{children}</Section>
          <Section style={{ padding: '24px 32px 32px', background: palette.paper, font: `400 12px/18px ${fonts.body}`, color: palette.muted }}>
            {footer}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export const footerText = { margin: '0 0 8px', font: `400 12px/18px ${fonts.body}`, color: palette.muted } as const;
export const footerLink = { color: palette.ink } as const;
export { Link };
