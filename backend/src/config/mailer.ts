import nodemailer, { Transporter } from 'nodemailer';

export interface MailerConfig {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
  isReady: boolean;
}

export function getMailerConfig(): MailerConfig {
  const enabled = String(process.env.EMAIL_ENABLED || 'false').trim().toLowerCase() === 'true';
  const host = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? String(process.env.SMTP_SECURE).trim().toLowerCase() === 'true'
      : port === 465;
  const user = (process.env.SMTP_USER || '').trim();
  // Strip accidental spaces copied from Gmail 16-character App Password UI
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  const from = (
    process.env.EMAIL_FROM ||
    (user ? `"DrinkIt" <${user}>` : '"DrinkIt" <no-reply@drinkit.app>')
  ).trim();

  return {
    enabled,
    host,
    port,
    secure,
    user,
    pass,
    from,
    isReady: enabled && user.length > 0 && pass.length > 0,
  };
}

export function createMailerTransporter(cfg: MailerConfig = getMailerConfig()): Transporter {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
}
