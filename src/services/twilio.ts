import twilio from 'twilio';
import { config } from '../domain/token/key'; 

function assertTwilioConfig() {
  if (!config.twillioAccountSid) throw new Error('TWILLIO_ACCOUNT_SID not configured');
  if (!config.twillioAuthToken) throw new Error('TWILLIO_AUTH_TOKEN not configured');
  if (!config.twillioNumber) throw new Error('TWILLIO_NUMBER not configured');
}

export async function sendMessage({
  message,
  recipients,
}: {
  message: string;
  recipients: string[];
}): Promise<void> {
  try {
    assertTwilioConfig();
    const client = twilio(config.twillioAccountSid, config.twillioAuthToken);

    await Promise.all(recipients.map(async (recipient) => {
      await client.messages.create({
        from: config.twillioNumber,
        body: message,
        to: recipient,
      });
      console.log(`SMS queued to ${recipient}`);
    }));
  } catch (error) {
    console.error('SMS Send Error:', error);
    throw new Error('Failed to send messages');
  }
}

export async function sendWhatsappClientReview({
  variables,
  recipients,
}: {
  variables: string[];
  recipients: string;
  
}): Promise<void> {
  try {
    assertTwilioConfig();
    const client = twilio(config.twillioAccountSid, config.twillioAuthToken);

    if (!config.twillioContentId || !config.twillioServiceId) {
      throw new Error('Missing WhatsApp configuration');
    }

    const contentVariables = {};
    variables.forEach((value, index) => {
      contentVariables[(index + 1).toString()] = value;
    });

    await client.messages.create({
      to: `whatsapp:${recipients}`,
      contentSid: config.twilioClientReviewContentId,
      messagingServiceSid: config.twillioServiceId,
      contentVariables: JSON.stringify(contentVariables),
    });
    console.log(`WhatsApp message sent to ${recipients}`);
  } catch (error) {
    console.error('WhatsApp Send Error:', error);
    throw new Error('Failed to send WhatsApp message');
  }
}

export async function sendWhatsappMessage({
  message,
  recipients,
}: {
  message: string;
  recipients: string;
}): Promise<void> {
  try {
    assertTwilioConfig();
    const client = twilio(config.twillioAccountSid, config.twillioAuthToken);

    if (!config.twillioContentId || !config.twillioServiceId) {
      throw new Error('Missing WhatsApp configuration');
    }

    await client.messages.create({
      to: `whatsapp:${recipients}`,
      contentSid: config.twillioContentId,
      messagingServiceSid: config.twillioServiceId,
      contentVariables: JSON.stringify({ '1': message }),
    });
    console.log(`WhatsApp message sent to ${recipients}`);
  } catch (error) {
    console.error('WhatsApp Send Error:', error);
    throw new Error('Failed to send WhatsApp message');
  }
}
