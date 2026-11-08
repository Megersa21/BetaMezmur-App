import nodemailer from 'nodemailer';

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

// Reuse one transporter instead of creating a new one for every email.
let emailTransporter: ReturnType<typeof nodemailer.createTransport> | undefined;

function getEmailTransporter() {
  if (emailTransporter) {
    return emailTransporter;
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASSWORD } =
    process.env;

  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD) {
    throw new Error('SMTP configuration is incomplete.');
  }

  const port = Number(SMTP_PORT);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('SMTP_PORT is invalid.');
  }

  emailTransporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: SMTP_SECURE === 'true',

    auth: {
      user: SMTP_USER,
      pass: SMTP_PASSWORD,
    },

    // Reuse SMTP connections.
    pool: true,
    maxConnections: 2,
    maxMessages: 100,

    // Prevent requests from waiting indefinitely.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });

  return emailTransporter;
}

export async function sendEmail(options: SendEmailOptions): Promise<void> {
  const from = process.env.SMTP_FROM;

  if (!from) {
    throw new Error('SMTP_FROM is not configured.');
  }

  const transporter = getEmailTransporter();

  await transporter.sendMail({
    from,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
  });
}
