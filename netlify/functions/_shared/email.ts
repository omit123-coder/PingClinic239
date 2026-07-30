import nodemailer from 'nodemailer';

let transporter: ReturnType<typeof nodemailer.createTransport> | undefined;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD }
    });
  }
  return transporter;
}

export async function sendFounderNotification(subject: string, html: string) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.warn('Gmail credentials not set; skipping founder notification email:', subject);
    return;
  }
  await getTransporter().sendMail({
    from: process.env.GMAIL_USER,
    to: process.env.GMAIL_USER,
    subject: subject,
    html: html
  });
}

export async function sendClientEmail(to: string, subject: string, html: string) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.warn('Gmail credentials not set; skipping client email:', subject);
    return;
  }
  await getTransporter().sendMail({
    from: process.env.GMAIL_USER,
    to: to,
    subject: subject,
    html: html
  });
}
