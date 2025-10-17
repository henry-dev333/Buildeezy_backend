// whatsappAlertService.ts - Updated with new templates
import axios from "axios";

export { getMessageHistory, paramArgs, sendWhatsAppAlert, sendWhatsAppAlertToMultipleUsers, TGetWhatsAppMessageHistoryParams, WhatsAppTemplateBody };

const templateProjectId = process.env.MESSAGEBIRD_TEMPLATE_PROJECT_ID || "09d913f2-eb11-4fd1-9fa3-6f93072b3271";

const CONTENT_TEMPLATES = {
  // NOTIFICATIONS
  // buildeezy_notifications:"You have a new notification",
  // TRANSACTION_NOTIFICATION: "You have a new transaction notification",
  GENERAL_NOTIFICATION: 'You have a new notification',
  LEADS_INVITATION_CUSTOM_MESSAGE: '{{0}}', // custom message
  REVIEW_RECEIVED: '{{0}}', // e.g. "{actorName} has reviewed your profile"
  LEADS_INVITATION: 'Please join buildeezy',
  POST_JOB: 'A new job has been posted',
  CREATE_MILESTONE: 'A new milestone has been created',
  ACCEPT_MILESTONE: 'Great news! Your milestone has been accepted',
  REJECT_MILESTONE: 'Your milestone has been rejected',
  CANCEL_MILESTONE: 'Your milestone has been cancelled',
  UPDATE_MILESTONE: 'A milestone has been updated',
  DELETE_MILESTONE: 'A milestone has been deleted',
  ADD_BID: 'You have received a new bid',
  REJECT_BID: 'Your bid has been rejected',
  APPROVE_BID: 'Congratulations! Your bid has been approved',
  ADD_PAST_CLIENT: 'You have been added as a past client',
  PWD_CHANGE: 'Your password has been changed',
  CONTRACTOR_INVITATION: 'You have been invited to work on a project',
  TEAM_INVITATION: 'You have been invited to join a team',
  SETTINGS_UPDATE: 'Your settings have been updated',

  // PAYMENT
  PAY_MILESTONE: 'A milestone has been paid. You can start working on it',
  RELEASE_PAYMENT: 'A transaction of {{amount}} has been made on your Buildeezy account',

  // NEW: AUTO-RELEASE PAYMENT TEMPLATES
  AUTO_RELEASE_PAYMENT: 'Your payment of {{amount}} has been automatically released after 7 days. The funds are now available in your account.',
  PAYMENT_AUTO_RELEASED_CLIENT: 'Payment of {{amount}} has been automatically released to the service provider as no response was received within 7 days.',
  AUTO_RELEASE_REMINDER: 'Payment of {{amount}} will be automatically released in {{timeRemaining}} if no action is taken. Please review the milestone.',

  // MILESTONE PAYMENT REQUEST
  MILESTONE_PAYMENT_REQUESTED: 'Payment has been requested for milestone of {{amount}}. You have 7 days to review and take action.',

  // STARTBUTTON PAYMENT TEMPLATES
  STARTBUTTON_PAYMENT_SUCCESS: 'Your StartButton payment of {{amount}} {{currency}} has been processed successfully.',
  STARTBUTTON_PAYMENT_FAILED: 'Your StartButton payment of {{amount}} {{currency}} could not be processed. Please try again.',

  // PAYMENT METHOD NOTIFICATIONS
  PAYMENT_METHOD_SWITCHED: 'Payment method has been updated for your transaction.',
  CURRENCY_CONVERTED: 'Your payment has been converted from USD {{usdAmount}} to {{localCurrency}} {{localAmount}} at rate {{exchangeRate}}.',
} as const;

function generateTemplate(template: keyof typeof CONTENT_TEMPLATES, ...args: string[]) {
  const message = CONTENT_TEMPLATES[template].replace(/{{(.*?)}}/g, (match, p1) => {
    const argIndex = parseInt(p1);
    if (!isNaN(argIndex)) {
      return args[argIndex] || match;
    }
    // Handle named parameters
    const namedParams: { [key: string]: string } = {
      amount: args[0] || '',
      currency: args[1] || '',
      timeRemaining: args[1] || '',
      usdAmount: args[0] || '',
      localCurrency: args[1] || '',
      localAmount: args[2] || '',
      exchangeRate: args[3] || '',
    };
    return namedParams[p1] || match;
  });

  return message;
}

type paramArgs = {
  key: string;
  value: string;
}

interface WhatsAppTemplateBody {
  receiver: {
    contacts: Array<{
      identifierValue: string;
    }>;
  };
  template: {
    projectId: string;
    version: 'latest';
    locale: 'en_AU' | 'en';
    parameters: Array<{
      type: 'string';
    } & paramArgs>;
  };
  tags?: Array<string>;
}

// Add helper to extract detailed error information (especially for axios errors)
function extractErrorDetails(error: any) {
  // If axios exposes isAxiosError, use it; otherwise fallback to basic shape checks
  const isAxiosErr = typeof (axios as any).isAxiosError === 'function' && (axios as any).isAxiosError(error);

  if (isAxiosErr) {
    return {
      message: error.message,
      code: error.code,
      status: error.response?.status,
      statusText: error.response?.statusText,
      responseHeaders: error.response?.headers,
      responseData: error.response?.data,
      request: {
        method: error.config?.method,
        url: error.config?.url,
        headers: error.config?.headers,
        data: error.config?.data,
      },
      stack: error.stack,
    };
  }

  // Generic error fallback
  return {
    message: error?.message ?? String(error),
    name: error?.name,
    stack: error?.stack,
    raw: error,
  };
}

async function sendWhatsAppAlert(params: {
  phoneNumber: string,
  template: keyof typeof CONTENT_TEMPLATES,
  receiverName: string,
  contentArgs?: string[],
  appLink: string,
}) {
  // If explicitly disabled via env, skip sending
  if (process.env.DISABLE_WHATSAPP === 'true') {
    console.log('🚫 WhatsApp notifications disabled by DISABLE_WHATSAPP env flag');
    return;
  }

  // Basic env validation: if MessageBird isn't configured, skip sending
  const baseUrl = process.env.MESSAGEBIRD_BASE_URL;
  const workspaceId = process.env.MESSAGEBIRD_WORKSPACE_ID;
  const channelId = process.env.MESSAGEBIRD_CHANNEL_ID;
  const apiKey = process.env.MESSAGEBIRD_API_KEY;

  if (!baseUrl || !workspaceId || !channelId || !apiKey) {
    console.log('🚫 MessageBird not configured (missing env vars), skipping WhatsApp send');
    return;
  }

  const { phoneNumber, template, receiverName, contentArgs, appLink } = params;

  const content = generateTemplate(template, ...(contentArgs || []));

  const data: WhatsAppTemplateBody = {
    tags: [template],
    receiver: {
      contacts: [
        {
          identifierValue: phoneNumber,
        },
      ],
    },
    template: {
      projectId: templateProjectId,
      version: "latest",
      locale: "en_AU",
      parameters: [
        {
          type: "string",
          key: "receiver_name",
          value: receiverName
        },
        {
          type: "string",
          key: "content",
          value: content
        },
        {
          type: "string",
          key: "app_link",
          value: appLink
        }
        //      {
        //   type: "string",
        //   key: "User",
        //   value: receiverName
        // }
      ]
    },


  };

  const url = `${baseUrl}/workspaces/${workspaceId}/channels/${channelId}/messages`!;
  // apiKey is already validated above

  try {
    await axios.post(url, data, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "*/*",
      },
    });
    console.log(`📧 Send whatsapp alert to ${phoneNumber} with template ${template} success`);
  } catch (error) {
    const details = extractErrorDetails(error);
    console.log(`📧 Send whatsapp alert to ${phoneNumber} with template ${template} failed`, details);
  }
}

async function sendWhatsAppAlertToMultipleUsers(
  template: keyof typeof CONTENT_TEMPLATES,
  data: {
    phoneNumber: string,
    receiverName: string,
    contentArgs?: string[],
    appLink: string,
  }[]
) {
  if (process.env.DISABLE_WHATSAPP === 'true') {
    console.log('🚫 WhatsApp notifications disabled by DISABLE_WHATSAPP env flag');
    return;
  }
  console.log('🚀 ~ sendWhatsAppAlertToMultipleUsers ~ data:', data);
  const baseUrl = process.env.MESSAGEBIRD_BASE_URL;
  const workspaceId = process.env.MESSAGEBIRD_WORKSPACE_ID;
  const channelId = process.env.MESSAGEBIRD_CHANNEL_ID;
  const apiKey = process.env.MESSAGEBIRD_API_KEY;

  if (!baseUrl || !workspaceId || !channelId || !apiKey) {
    console.log('🚫 MessageBird not configured (missing env vars), skipping bulk WhatsApp sends');
    return;
  }

  const results = {};
  const url = `${baseUrl}/workspaces/${workspaceId}/channels/${channelId}/messages`!;

  const BATCH_SIZE = 20;
  const DELAY_MS = 1000;

  const batches = [];
  for (let i = 0; i < data.length; i += BATCH_SIZE) {
    batches.push(data.slice(i, i + BATCH_SIZE));
  }

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    const promises = batch
      .filter((item) => !!item.phoneNumber)
      .map(async (item) => {
        const data: WhatsAppTemplateBody = {
          tags: [template],
          receiver: {
            contacts: [
              {
                identifierValue: item.phoneNumber,
              }
            ]
          },
          template: {
            projectId: templateProjectId,
            version: "latest",
            locale: "en_AU",
            parameters: [
              {
                type: "string",
                key: "receiver_name",
                value: item.receiverName
              },
              {
                type: "string",
                key: "content",
                value: generateTemplate(template, ...(item.contentArgs || []))
              },
              {
                type: "string",
                key: "app_link",
                value: item.appLink
              }
            ],
          },
        };

        try {
          await axios.post(url, data, {
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
              Accept: "*/*",
            },
          });

          console.log(`📧 Send whatsapp alert to ${item.phoneNumber} with template ${template} success`);
          results[item.phoneNumber] = true;
        } catch (error) {
          const details = extractErrorDetails(error);
          console.log(`📧 Send whatsapp alert to ${item.phoneNumber} with template ${template} failed`, details);
          results[item.phoneNumber] = false;
        }
      })

    await Promise.all(promises);

    if (i < batches.length - 1) {
      await new Promise(resolve => setTimeout(resolve, DELAY_MS));
    }
  }

  return results;
}

type TGetWhatsAppMessageHistoryParams = {
  limit?: number;
  direction?: 'outgoing' | 'incoming';
  platform?: 'whatsapp' | 'sms';
  messageTypes?: ('text' | 'html' | 'image' | 'file' | 'gif' | 'location' | 'carousel' | 'list' | 'section' | 'authentication' | 'template' | 'action')[];
  startAt?: string;
  endAt?: string;
  tags?: string[];
  status?: ('accepted' | 'rejected' | 'processing' | 'scheduled' | 'sent' | 'sending_failed' | 'delivered' | 'delivery_failed' | 'deleted' | 'skipped')[];
  pageToken?: string;
}

async function getMessageHistory({
  limit = 1000,
  direction = 'outgoing',
  platform = 'whatsapp',
  messageTypes = ['list'],
  startAt,
  endAt,
  tags,
  status,
  pageToken,
}: TGetWhatsAppMessageHistoryParams) {
  const baseUrl = process.env.MESSAGEBIRD_BASE_URL;
  const workspaceId = process.env.MESSAGEBIRD_WORKSPACE_ID;
  const channelId = process.env.MESSAGEBIRD_CHANNEL_ID;

  const queryParameters = new URLSearchParams({
    ...(!!limit && { limit: limit.toString() }),
    ...(!!direction && { direction: direction }),
    ...(!!platform && { platform: platform }),
    ...(!!messageTypes && { messageTypes: typeof messageTypes === 'string' ? messageTypes : messageTypes.join(',') }),
    ...(!!startAt && { startAt: startAt }),
    ...(!!endAt && { endAt: endAt }),
    ...(!!tags && { tags: typeof tags === 'string' ? tags : tags.join(',') }),
    ...(!!status && { status: typeof status === 'string' ? status : status.join(',') }),
    ...(!!pageToken && { pageToken: pageToken }),
  });


  console.log('🚀 ~ getMessageHistory: ~ queryParameters:', queryParameters.toString())

  const url = `${baseUrl}/workspaces/${workspaceId}/channels/${channelId}/messages?${queryParameters.toString()}`!;
  const key = process.env.MESSAGEBIRD_API_KEY!;

  try {
    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Accept: "*/*",
      },
    });
    return response.data;
  } catch (error) {
    const details = extractErrorDetails(error);
    console.log('🚫 getMessageHistory failed', details);
    throw error; // preserve original behavior for callers
  }
}
