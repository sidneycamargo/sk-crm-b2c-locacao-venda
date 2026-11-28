import nodemailer from 'nodemailer'
import { config } from './config.js'

const transport = config.smtp.host
  ? nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    })
  : null

export async function sendPasswordReset(to: string, link: string): Promise<void> {
  if (!transport) {
    console.log(`[mailer] SMTP não configurado. Link de recuperação para ${to}: ${link}`)
    return
  }
  await transport.sendMail({
    from: config.smtp.from,
    to,
    subject: 'Recuperação de senha',
    text: `Para redefinir sua senha acesse: ${link}\n\nO link expira em 1 hora. Se não foi você, ignore este e-mail.`,
  })
}
