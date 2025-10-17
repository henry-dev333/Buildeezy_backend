// utils/mail.ts (Updated)
import ejs from 'ejs'
import nodemailer from 'nodemailer'
import path from 'path'
import { config } from '../domain/token/key'

export { sendMail, sendMailToMultipleUsers, sendSimpleMail, SUBJECTS, TEMPLATES }

enum TEMPLATES {
  ONETIMEPASSWORD = 'oneTimePassword',
  CONTRACTORINVITATION = 'contractorInvitation',
  REGISTER_INVITATION = 'registerInvitation',
  // New team invitation templates
  TEAM_INVITATION = 'teamInvitation',
  WELCOME_TEAM_MEMBER = 'welcomeTeamMember',
  EXISTING_USER_WELCOME = 'existingUserWelcome',
  INVITATION_ACCEPTED = 'invitationAccepted',
  INVITATION_CANCELLED = 'invitationCancelled',
  PAST_CLIENT_REVIEW = 'pastClientReview',
  PASSWORD_CHANGE = 'passwordChange',
  SETTINGS_UPDATE = 'settingsUpdate'
}

enum SUBJECTS {
  ONETIMEPASSWORD = 'Buildeezy : Your One-Time Password (OTP) for Verification',
  REGISTER_INVITATION = 'Buildeezy : You\'re Invited to Join Us!',
  // New team invitation subjects
  TEAM_INVITATION = 'You\'re invited to join our team on Buildeezy',
  WELCOME_TO_TEAM = 'Welcome to the team - Your account is ready!',
  ADDED_TO_TEAM = 'You\'ve been added to a team on Buildeezy',
  TEAM_INVITATION_ACCEPTED = 'Team invitation accepted',
  TEAM_INVITATION_CANCELLED = 'Team invitation cancelled',
  PAST_CLIENT_REVIEW = 'has added you as a past client – Share your experience',
  PASSWORD_CHANGE = 'Your Password Has Been Successfully Changed',
  SETTINGS_UPDATE = 'Buildeezy Account Settings Changed'
}

type EmailArgs = {
  identifier: string
  data: object
  subject: string
  to: string
  from?: string
}

type NodemailerErgs = {
  subject: string
  to: string
  from: string
  html: string
}

const sendMail = async ({
  identifier,
  data,
  subject,
  to,
  from = config.email,
}: EmailArgs) => {
  try {
    const template = await renderTemplate({ identifier, data })
    const options = {
      from,
      to,
      subject,
      html: template,
    }
    await sendMailThroughNodemailer(options)
    return true
  } catch (err) {
    console.error(`[mail] Failed to send email to ${to} (template=${identifier}):`, err)
    throw err
  }
}

const sendMailToMultipleUsers = async (users: Omit<EmailArgs, 'identifier' | 'from'>[], identifier: string) => {
  const BATCH_SIZE = 20;
  const DELAY_MS = 1000;
  const results = {};
  const batches = [];
  for (let i = 0; i < users.length; i += BATCH_SIZE) {
    batches.push(users.slice(i, i + BATCH_SIZE));
  }

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];

    const promises = batch.map(async (user) => {
      const template = await renderTemplate({ identifier, data: user.data })
      const options = {
        from: config.email,
        to: user.to,
        subject: user.subject,
        html: template,
      }
      try {
        await sendMailThroughNodemailer(options)
        results[user.to] = true;
      } catch (error) {
        results[user.to] = false;
      }
    })
    await Promise.all(promises)
    await new Promise(resolve => setTimeout(resolve, DELAY_MS))
  }
  return results;
}

const renderTemplate = async ({
  identifier,
  data,
}: {
  identifier: string
  data: object
}) => {
  try {
    // ensure correct path assembly and avoid accidental leading slashes
    const templatePath = path.join(__dirname, 'templates', `${identifier}.ejs`)
    const renderData = await ejs.renderFile(templatePath, data)
    return renderData
  } catch (err) {
    console.error(`[mail] Failed to render template ${identifier}:`, err)
    throw err
  }
}

const sendMailThroughNodemailer = async (options: NodemailerErgs) => {
  const transporter = nodemailer.createTransport({
    host: 'smtpout.secureserver.net',
    port: 587,
    pool: true,
    secure: false,
    auth: {
      user: options.from,
      pass: config.emailPassword,
    },
    connectionTimeout: 5 * 60 * 1000,
    tls: {
      rejectUnauthorized: false,
    },
  })
  try {
    const info = await transporter.sendMail(options)
    console.info(`[mail] Message sent to ${options.to}: ${info && (info.messageId || JSON.stringify(info))}`)
    return info
  } catch (err) {
    console.error(`[mail] Nodemailer send failed for ${options.to}:`, err)
    throw err
  }
}

// A lightweight helper to send plain HTML emails without using templates.
const sendSimpleMail = async ({
  to,
  subject,
  html,
  from = config.email,
}: {
  to: string
  subject: string
  html: string
  from?: string
}) => {
  try {
    const info = await sendMailThroughNodemailer({ subject, to, from, html })
    return info
  } catch (err) {
    console.error(`[mail] sendSimpleMail failed for ${to}:`, err)
    throw err
  }
}