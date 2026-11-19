import { Button, Section, Text } from '@react-email/components';
import { Layout, Link, fonts, footerLink, footerText, palette } from './Layout';

export type ConfirmProps = { email: string; confirmUrl: string; postalAddress: string; privacyUrl: string; days?: number; logoUrl?: string };

const text = { margin: '0 0 20px', font: `400 16px/26px ${fonts.body}`, color: palette.ink } as const;
const small = { margin: '0 0 20px', font: `400 14px/22px ${fonts.body}`, color: palette.muted } as const;

/** The double opt-in email (canvas: ConfirmEmail). One-off and transactional: no unsubscribe link, no tracking. */
export function Confirm({ email, confirmUrl, postalAddress, privacyUrl, days = 7, logoUrl }: ConfirmProps) {
  return (
    <Layout
      logoUrl={logoUrl}
      preview="One click to start getting Augur updates. Ignore this if it wasn't you."
      footer={
        <>
          <Text style={footerText}>Sent once, because this address was entered in the sign-up form at augur.net.</Text>
          <Text style={footerText}><Link href={privacyUrl} style={footerLink}>Privacy policy</Link></Text>
          <Text style={{ ...footerText, margin: 0 }}>Lituus Foundation · {postalAddress}</Text>
        </>
      }
    >
      <Text style={{ margin: '0 0 20px', font: `600 28px/34px ${fonts.heading}`, letterSpacing: '-0.005em' }}>Confirm your subscription</Text>
      <Text style={text}>Someone, hopefully you, asked for Augur updates at <strong>{email}</strong>. Confirm and we'll start sending progress reports and news about Augur.</Text>
      <Section style={{ padding: '4px 0 20px' }}>
        <Button href={confirmUrl} style={{ padding: '14px 24px', background: palette.deep, color: palette.white, font: `600 16px/20px ${fonts.heading}` }}>Confirm subscription</Button>
      </Section>
      <Text style={small}>
        The button works for {days} days. If it doesn't open, copy this link into your browser:<br />
        <Link href={confirmUrl} style={{ color: palette.ink, wordBreak: 'break-all' }}>{confirmUrl}</Link>
      </Text>
      <Text style={{ ...small, margin: 0 }}>Didn't ask for this? Ignore this email. You won't be added, and we won't write again.</Text>
    </Layout>
  );
}
