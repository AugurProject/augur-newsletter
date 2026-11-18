import { Button, Section, Text } from '@react-email/components';
import { Layout, fonts, footerText, palette } from './Layout';

export type ConfirmProps = { confirmUrl: string; postalAddress: string };

const text = { margin: '0 0 16px', font: `400 16px/26px ${fonts.body}`, color: palette.ink } as const;

/** The double opt-in email. Copy is a placeholder until the screens thread settles it. */
export function Confirm({ confirmUrl, postalAddress }: ConfirmProps) {
  return (
    <Layout
      preview="Confirm your Augur subscription"
      footer={
        <>
          <Text style={footerText}>Someone, hopefully you, entered this address at augur.net. If it wasn't you, ignore this email and nothing more will arrive.</Text>
          <Text style={{ ...footerText, margin: 0 }}>Lituus Foundation · {postalAddress}</Text>
        </>
      }
    >
      <Text style={{ margin: '0 0 16px', font: `600 28px/34px ${fonts.heading}` }}>Confirm your subscription</Text>
      <Text style={text}>Confirm this address to get Augur's progress reports by email. The link works for 7 days.</Text>
      <Section style={{ paddingTop: 8 }}>
        <Button href={confirmUrl} style={{ padding: '14px 24px', background: palette.deep, color: palette.white, font: `600 16px/20px ${fonts.heading}` }}>Confirm subscription</Button>
      </Section>
    </Layout>
  );
}
