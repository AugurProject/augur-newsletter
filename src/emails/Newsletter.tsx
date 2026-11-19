import { Button, Section, Text } from '@react-email/components';
import { Layout, Link, fonts, footerLink, footerText, palette } from './Layout';

export type NewsletterProps = {
  subject: string;
  previewText: string;
  /** Campaign body, already converted from Markdown to HTML. */
  bodyHtml: string;
  unsubscribeUrl: string;
  postalAddress: string;
  privacyUrl: string;
  logoUrl?: string;
  cta?: { label: string; href: string };
};

export function Newsletter({ previewText, bodyHtml, unsubscribeUrl, postalAddress, privacyUrl, cta, logoUrl }: NewsletterProps) {
  return (
    <Layout
      logoUrl={logoUrl}
      preview={previewText}
      footer={
        <>
          <Text style={footerText}>You're getting this because you subscribed at augur.net.</Text>
          <Text style={footerText}><Link href={unsubscribeUrl} style={footerLink}>Unsubscribe</Link> · <Link href={privacyUrl} style={footerLink}>Privacy policy</Link></Text>
          <Text style={{ ...footerText, margin: 0 }}>Lituus Foundation · {postalAddress}</Text>
        </>
      }
    >
      <div className="body" style={{ font: `400 16px/26px ${fonts.body}`, color: palette.ink }} dangerouslySetInnerHTML={{ __html: bodyHtml }} />
      {cta ? (
        <Section style={{ paddingTop: 8 }}>
          <Button href={cta.href} style={{ padding: '14px 24px', background: palette.deep, color: palette.white, font: `600 16px/20px ${fonts.heading}` }}>{cta.label}</Button>
        </Section>
      ) : null}
    </Layout>
  );
}
