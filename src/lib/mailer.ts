import { SESv2Client, SendEmailCommand, SESv2ServiceException } from '@aws-sdk/client-sesv2';
import { env } from '../env';

export type OutgoingMessage = {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
  /** Become SES message tags, so SNS events can be matched back to a campaign and subscriber. */
  tags?: Record<string, string>;
};

/** `retry`: throttling or a server error, try again later. `pause`: SES stopped the account. */
export class SendError extends Error {
  constructor(message: string, readonly kind: 'retry' | 'reject' | 'pause') {
    super(message);
  }
}

export interface Mailer {
  send(message: OutgoingMessage): Promise<{ messageId: string }>;
}

export class SesMailer implements Mailer {
  private client = new SESv2Client({ region: env().AWS_REGION });

  async send(m: OutgoingMessage) {
    try {
      const out = await this.client.send(new SendEmailCommand({
        FromEmailAddress: m.from,
        Destination: { ToAddresses: [m.to] },
        ReplyToAddresses: m.replyTo ? [m.replyTo] : undefined,
        ConfigurationSetName: env().SES_CONFIGURATION_SET,
        EmailTags: Object.entries(m.tags ?? {}).map(([Name, Value]) => ({ Name, Value })),
        Content: {
          Simple: {
            Subject: { Data: m.subject, Charset: 'UTF-8' },
            Body: { Html: { Data: m.html, Charset: 'UTF-8' }, Text: { Data: m.text, Charset: 'UTF-8' } },
            Headers: Object.entries(m.headers ?? {}).map(([Name, Value]) => ({ Name, Value })),
          },
        },
      }));
      return { messageId: out.MessageId ?? '' };
    } catch (error) {
      throw classify(error);
    }
  }
}

export function classify(error: unknown): SendError {
  if (error instanceof SESv2ServiceException) {
    if (error.name === 'SendingPausedException' || error.name === 'AccountSuspendedException') {
      return new SendError(error.message, 'pause');
    }
    if (error.name === 'TooManyRequestsException' || error.name === 'LimitExceededException' || error.$fault === 'server') {
      return new SendError(error.message, 'retry');
    }
    return new SendError(error.message, 'reject');
  }
  // Network failures and the like: worth another try.
  return new SendError(error instanceof Error ? error.message : String(error), 'retry');
}

/** Development and tests: keeps messages in memory and never touches the network. */
export class LogMailer implements Mailer {
  readonly sent: OutgoingMessage[] = [];
  private count = 0;

  async send(m: OutgoingMessage) {
    this.sent.push(m);
    if (env().NODE_ENV === 'development') console.info(`[mail] to=${m.to} subject=${JSON.stringify(m.subject)}`);
    return { messageId: `log-${++this.count}` };
  }
}

let mailer: Mailer | undefined;

export function getMailer(): Mailer {
  mailer ??= env().MAIL_TRANSPORT === 'aws' ? new SesMailer() : new LogMailer();
  return mailer;
}

export function setMailer(next: Mailer | undefined) {
  mailer = next;
}
