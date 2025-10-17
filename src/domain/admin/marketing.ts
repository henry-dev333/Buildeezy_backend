import sgMail from "@sendgrid/mail";
import { Repository, In, Not, EntityManager } from "typeorm";
import { User, USER_TYPE, STATUS } from "../../database/entity/User";
import * as formidable from 'formidable'
import { uploadToS3WithPresignedUrl } from "../upload/fileUpload";

export interface SendGridCampaignData {
  name: string;
  subject: string;
  sender_id: number;
  list_ids?: number[];
  segment_ids?: number[];
  categories?: string[];
  send_at?: string;
  email_config: {
    subject: string;
    html_content: string;
    plain_content?: string;
    generate_plain_content?: boolean;
    editor: "code" | "design";
  };
}

export interface SendGridContactList {
  name: string;
  contact_count?: number;
}

export interface CampaignStats {
  delivered: number;
  opens: number;
  unique_opens: number;
  clicks: number;
  unique_clicks: number;
  bounces: number;
  spam_reports: number;
  unsubscribes: number;
  blocks: number;
  invalids: number;
  processed: number;
  deferred: number;
  dropped: number;
}

export interface CampaignTableRow {
  id: string;
  name: string;
  status: "draft" | "sent" | "scheduled";
  total: number;
  unique_opens: number;
  unique_clicks: number;
  response_rate: number;
  sent_at?: string;
  created_at: string;
  updated_at: string;
  open_rate: number;
  click_rate: number;
  bounce_rate: number;
  unsubscribe_rate: number;
  delivery_rate: number;
  spam_rate: number;
  stats?: CampaignStats;
}

export interface CampaignDashboardResponse {
  campaigns: CampaignTableRow[];
  summary: {
    total_campaigns: number;
    draft_campaigns: number;
    sent_campaigns: number;
    scheduled_campaigns: number;
    total_sent: number;
    total_opens: number;
    total_clicks: number;
    avg_open_rate: number;
    avg_click_rate: number;
    avg_delivery_rate: number;
    avg_bounce_rate: number;
  };
  pagination?: {
    page: number;
    page_size: number;
    total_pages: number;
    has_next: boolean;
    has_previous: boolean;
  };
}

// Fix: Update interface to use formidable.File for server-side
export interface CreateMailRequest {
  subject: string;
  audience_type: "client" | "contractor" | "specialist" | "vendor" | "all";
  channel_type: string;
  description?: string;
  uploaded_files?: formidable.File[]; // Changed from File[] to formidable.File[]
  schedule_at?: string;
  send_immediately?: boolean;
}

export class SendGridNativeCampaignService {
  private apiKey: string;
  private baseUrl = "https://api.sendgrid.com/v3";
  private userRepository: Repository<User>;
  private fromEmail = "support@buildeezy.com";
  private fromName = "Buildeezy";

  constructor(apiKey: string, entityManager: EntityManager) {
    this.apiKey = process.env.SENDGRID_API_KEY || apiKey;
    console.log("api key", this.apiKey, apiKey);
    sgMail.setApiKey(this.apiKey);
    this.userRepository = entityManager.getRepository(User);
  }

  private async apiRequest(
    endpoint: string,
    method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
    data?: any
  ) {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: data ? JSON.stringify(data) : undefined,
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`SendGrid API Error: ${response.status} - ${errorData}`);
    }

    return await response.json();
  }


  private mapAudienceTypeToUserTypes(audienceType: string): USER_TYPE[] {
    const mapping: Record<string, USER_TYPE[]> = {
      client: [USER_TYPE.CLIENT],
      contractor: [USER_TYPE.CONTRACTER, USER_TYPE.CONTRACTER_V2],
      specialist: [USER_TYPE.SPECIALIST, USER_TYPE.SPECIALIST_V2],
      vendor: [USER_TYPE.VENDOR],
      all: [
        USER_TYPE.CLIENT,
        USER_TYPE.CONTRACTER,
        USER_TYPE.CONTRACTER_V2,
        USER_TYPE.SPECIALIST,
        USER_TYPE.SPECIALIST_V2,
        USER_TYPE.VENDOR,
      ],
    };

    return mapping[audienceType] || [];
  }

  private async getRecipientsByAudienceType(
    audienceType: string
  ): Promise<{ email: string; firstName: string; lastName?: string }[]> {
    try {
      console.log(`Fetching recipients for audience type: ${audienceType}`);

      let whereCondition: any = {
        // Uncomment these if needed
        // status: In([STATUS.VERIFIED, STATUS.REGISTERED]),
        // emailVerifiedAt: Not(null),
      };

      // Only add userType filter if audience_type is not "all"
      if (audienceType !== "all") {
        const userTypes = this.mapAudienceTypeToUserTypes(audienceType);

        if (userTypes.length === 0) {
          throw new Error(`Invalid audience type: ${audienceType}`);
        }

        whereCondition.userType = In(userTypes);
        console.log(`Filtering by user types:`, userTypes);
      } else {
        console.log(`Fetching ALL users (no userType filter)`);
      }

      const users = await this.userRepository.find({
        where: whereCondition,
        select: ["email", "firstName", "lastName"],
      });

      console.log(
        `Found ${users.length} recipients for audience type: ${audienceType}`
      );

      return users.map((user) => ({
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName || undefined,
      }));
    } catch (error) {
      console.error("Error fetching recipients:", error);
      throw new Error(`Failed to fetch recipients: ${error.message}`);
    }
  }

  private generateHtmlContent(
    description: string,
    imageUrls: string[] = [],
    senderName?: string
  ): string {
    const displayName = senderName || "Buildeezy Team";

    let html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
        <style>
          body { 
            font-family: Arial, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
          }
          .container { 
            max-width: 600px; 
            margin: 0 auto; 
            padding: 20px;
            background-color: #ffffff;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          .header {
            text-align: center;
            padding-bottom: 20px;
            border-bottom: 2px solid #f0f0f0;
            margin-bottom: 20px;
          }
          .logo {
            font-size: 24px;
            font-weight: bold;
            color: #2c3e50;
          }
          .image { 
            max-width: 100%; 
            height: auto; 
            margin: 15px 0;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            display: block;
          }
          .description { 
            margin: 20px 0;
            font-size: 16px;
            line-height: 1.8;
            color: #444;
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e0e0e0;
            text-align: center;
            font-size: 14px;
            color: #666;
          }
          .image-container {
            text-align: center;
            margin: 20px 0;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">Buildeezy</div>
          </div>
    `;

    // Add description first
    if (description) {
      html += `<div class="description">${description.replace(/\n/g, "<br>")}</div>`;
    }

    // Add images with proper containers
    if (imageUrls.length > 0) {
      imageUrls.forEach((url, index) => {
        html += `
          <div class="image-container">
            <img src="${url}" alt="Email Attachment ${index + 1}" class="image" style="max-width: 100%; height: auto;">
          </div>
        `;
      });
    }

    html += `
          <div class="footer">
            <p>Best regards,<br>${displayName}</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return html;
  }


  async sendBulkEmails(
    recipients: { email: string; firstName: string; lastName?: string }[],
    subject: string,
    htmlContent: string,
    plainContent?: string,
    senderInfo?: { email: string; name: string }
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      if (recipients.length === 0) {
        throw new Error("No recipients found");
      }

      // Use provided sender info or fallback to default
      const fromEmail = senderInfo?.email || "support@buildeezy.com";
      const fromName = senderInfo?.name || "Buildeezy";

      console.log(`📧 Sending from: ${fromName} <${fromEmail}>`);

      const batchSize = 1000;
      const batches = [];

      for (let i = 0; i < recipients.length; i += batchSize) {
        batches.push(recipients.slice(i, i + batchSize));
      }

      const results = [];

      for (const batch of batches) {
        const personalizations = batch.map((recipient) => ({
          to: [
            {
              email: recipient.email,
              name: `${recipient.firstName} ${recipient.lastName || ""}`.trim(),
            },
          ],
          substitutions: {
            "-firstName-": recipient.firstName,
            "-fullName-": `${recipient.firstName} ${recipient.lastName || ""}`.trim(),
          },
        }));

        const mailData = {
          from: {
            email: fromEmail,
            name: fromName,
          },
          subject: subject,
          content: [
            ...(plainContent
              ? [
                {
                  type: "text/plain",
                  value: plainContent,
                },
              ]
              : []),
            {
              type: "text/html",
              value: htmlContent,
            },
          ],
          personalizations,
          tracking_settings: {
            click_tracking: { enable: true },
            open_tracking: { enable: true },
          },
          categories: ["marketing", "bulk_email"],
        };

        const response = await sgMail.send(mailData as any);
        results.push(response);

        console.log(`✅ Batch sent successfully to ${batch.length} recipients from ${fromEmail}`);

        if (batches.length > 1) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }

      return {
        success: true,
        messageId: results[0]?.[0]?.headers?.["x-message-id"],
      };
    } catch (error) {
      console.error("Error sending bulk emails:", error?.response?.body || error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  //   // Helper method to create a contact list
  async createContactList(name: string) {
    try {
      const payload = { name };
      const list = await this.apiRequest("/marketing/lists", "POST", payload);
      return list;
    } catch (error) {
      console.error("Error creating contact list:", error);
      throw error;
    }
  }

  //   // Helper method to add contacts to a list
  async addContactsToList(
    listId: string,
    recipients: { email: string; firstName: string; lastName?: string }[]
  ) {
    try {
      // SendGrid expects contacts in this format
      const contacts = recipients.map(recipient => ({
        email: recipient.email,
        first_name: recipient.firstName,
        last_name: recipient.lastName || "",
      }));

      // Add contacts in batches (SendGrid limit is usually 6MB or ~30k contacts)
      const batchSize = 1000;
      for (let i = 0; i < contacts.length; i += batchSize) {
        const batch = contacts.slice(i, i + batchSize);

        const payload = {
          list_ids: [listId],
          contacts: batch,
        };

        await this.apiRequest("/marketing/contacts", "PUT", payload);
        console.log(`Added batch ${Math.floor(i / batchSize) + 1} of contacts`);

        // Small delay between batches to avoid rate limiting
        if (i + batchSize < contacts.length) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
    } catch (error) {
      console.error("Error adding contacts to list:", error);
      throw error;
    }
  }

  //   // Method to send a campaign immediately
  async sendCampaign(campaignId: string) {
    try {
      const result = await this.apiRequest(
        `/marketing/singlesends/${campaignId}/schedule`,
        "PUT",
        { send_at: "now" }
      );
      return result;
    } catch (error) {
      console.error("Error sending campaign:", error);
      throw error;
    }
  }

  //   // Method to schedule a campaign
  async scheduleCampaign(campaignId: string, sendAt: Date) {
    try {
      const result = await this.apiRequest(
        `/marketing/singlesends/${campaignId}/schedule`,
        "PUT",
        { send_at: sendAt.toISOString() }
      );
      return result;
    } catch (error) {
      console.error("Error scheduling campaign:", error);
      throw error;
    }
  }

  //   // Helper method to strip HTML for plain text
  private stripHtml(html: string): string {
    return html
      .replace(/<[^>]*>/g, '') // Remove HTML tags
      .replace(/&nbsp;/g, ' ') // Replace &nbsp; with space
      .replace(/&amp;/g, '&') // Replace &amp; with &
      .replace(/&lt;/g, '<') // Replace &lt; with <
      .replace(/&gt;/g, '>') // Replace &gt; with >
      .replace(/&quot;/g, '"') // Replace &quot; with "
      .replace(/&#39;/g, "'") // Replace &#39; with '
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      .trim();
  }

  async getRecipientCount(audienceType: string): Promise<number> {
    try {
      const userTypes = this.mapAudienceTypeToUserTypes(audienceType);

      if (userTypes.length === 0) {
        return 0;
      }

      const count = await this.userRepository.count({
        where: {
          userType: In(userTypes),
          // Uncomment if needed
          // status: In([STATUS.VERIFIED, STATUS.REGISTERED]),
          // emailVerifiedAt: Not(null),
        },
      });

      return count;
    } catch (error) {
      console.error("Error getting recipient count:", error);
      return 0;
    }
  }

  async getCampaignStats(campaignId: string): Promise<CampaignStats | null> {
    try {
      const response = await this.apiRequest(
        `/marketing/stats/singlesends/${campaignId}`
      );

      const statsData = response.results[0].stats || response;

      return {
        delivered: statsData.delivered || 0,
        opens: statsData.opens || 0,
        unique_opens: statsData.unique_opens || 0,
        clicks: statsData.clicks || 0,
        unique_clicks: statsData.unique_clicks || 0,
        bounces: statsData.bounces || 0,
        spam_reports: statsData.spam_reports || 0,
        unsubscribes: statsData.unsubscribes || 0,
        blocks: statsData.blocks || 0,
        invalids: statsData.invalids || 0,
        processed: statsData.processed || 0,
        deferred: statsData.deferred || 0,
        dropped: statsData.dropped || 0,
      };
    } catch (error) {
      console.warn(`Could not fetch stats for campaign ${campaignId}:`, error);
      return null;
    }
  }

  async getCampaignsForTable(
    page: number = 1,
    pageSize: number = 10,
    status?: "draft" | "sent" | "scheduled"
  ): Promise<CampaignDashboardResponse> {
    const { result: campaigns, _metadata } = await this.getCampaigns(100);

    const filteredCampaigns = status
      ? campaigns.filter((c: any) => c.status === status)
      : campaigns;

    const campaignsWithStats = await Promise.all(
      filteredCampaigns.map(async (campaign: any) => {
        let stats: CampaignStats | null = null;

        if (campaign.status !== "draft") {
          stats = await this.getCampaignStats(campaign.id);
        }

        return this.formatCampaignForTable(campaign, stats);
      })
    );

    const totalCampaigns = campaignsWithStats.length;
    const totalPages = Math.ceil(totalCampaigns / pageSize);
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedCampaigns = campaignsWithStats.slice(startIndex, endIndex);

    const summary = this.calculateSummaryStats(campaignsWithStats);

    return {
      campaigns: paginatedCampaigns,
      summary,
      pagination: {
        page,
        page_size: pageSize,
        total_pages: totalPages,
        has_next: page < totalPages,
        has_previous: page > 1,
      },
    };
  }

  private formatCampaignForTable(
    campaign: any,
    stats?: CampaignStats | null
  ): CampaignTableRow {
    if (!stats) {
      return {
        id: campaign.id,
        name: campaign.name,
        status: campaign.status,
        total: 0,
        unique_opens: 0,
        unique_clicks: 0,
        response_rate: 0,
        sent_at: campaign.send_at,
        created_at: campaign.created_at,
        updated_at: campaign.updated_at,
        open_rate: 0,
        click_rate: 0,
        bounce_rate: 0,
        unsubscribe_rate: 0,
        delivery_rate: 0,
        spam_rate: 0,
        stats: null,
      };
    }

    const totalSent = stats.processed > 0
      ? stats.processed
      : (stats.delivered + stats.bounces + stats.blocks + stats.invalids + stats.dropped);

    const delivered = stats.delivered || 0;
    const uniqueOpens = stats.unique_opens || 0;
    const uniqueClicks = stats.unique_clicks || 0;

    return {
      id: campaign.id,
      name: campaign.name,
      status: campaign.status,
      total: totalSent,
      unique_opens: uniqueOpens,
      unique_clicks: uniqueClicks,
      response_rate:
        delivered > 0
          ? Number(((uniqueClicks / delivered) * 100).toFixed(2))
          : 0,
      sent_at: campaign.send_at,
      created_at: campaign.created_at,
      updated_at: campaign.updated_at,
      open_rate:
        delivered > 0
          ? Number(((uniqueOpens / delivered) * 100).toFixed(2))
          : 0,
      click_rate:
        uniqueOpens > 0
          ? Number(((uniqueClicks / uniqueOpens) * 100).toFixed(2))
          : 0,
      bounce_rate:
        totalSent > 0
          ? Number(((stats.bounces / totalSent) * 100).toFixed(2))
          : 0,
      unsubscribe_rate:
        delivered > 0
          ? Number(((stats.unsubscribes / delivered) * 100).toFixed(2))
          : 0,
      delivery_rate:
        totalSent > 0 ? Number(((delivered / totalSent) * 100).toFixed(2)) : 0,
      spam_rate:
        delivered > 0
          ? Number(((stats.spam_reports / delivered) * 100).toFixed(2))
          : 0,
      stats,
    };
  }

  private calculateSummaryStats(campaigns: CampaignTableRow[]) {
    const sentCampaigns = campaigns.filter((c) => c.status === "sent");
    const totalSent = sentCampaigns.reduce((sum, c) => sum + c.total, 0);
    const totalOpens = sentCampaigns.reduce(
      (sum, c) => sum + c.unique_opens,
      0
    );
    const totalClicks = sentCampaigns.reduce(
      (sum, c) => sum + c.unique_clicks,
      0
    );

    return {
      total_campaigns: campaigns.length,
      draft_campaigns: campaigns.filter((c) => c.status === "draft").length,
      sent_campaigns: campaigns.filter((c) => c.status === "sent").length,
      scheduled_campaigns: campaigns.filter((c) => c.status === "scheduled")
        .length,
      total_sent: totalSent,
      total_opens: totalOpens,
      total_clicks: totalClicks,
      avg_open_rate:
        sentCampaigns.length > 0
          ? Number(
            (
              sentCampaigns.reduce((sum, c) => sum + c.open_rate, 0) /
              sentCampaigns.length
            ).toFixed(2)
          )
          : 0,
      avg_click_rate:
        sentCampaigns.length > 0
          ? Number(
            (
              sentCampaigns.reduce((sum, c) => sum + c.click_rate, 0) /
              sentCampaigns.length
            ).toFixed(2)
          )
          : 0,
      avg_delivery_rate:
        sentCampaigns.length > 0
          ? Number(
            (
              sentCampaigns.reduce((sum, c) => sum + c.delivery_rate, 0) /
              sentCampaigns.length
            ).toFixed(2)
          )
          : 0,
      avg_bounce_rate:
        sentCampaigns.length > 0
          ? Number(
            (
              sentCampaigns.reduce((sum, c) => sum + c.bounce_rate, 0) /
              sentCampaigns.length
            ).toFixed(2)
          )
          : 0,
    };
  }

  async getCampaigns(page_size: number = 10, page_token?: string) {
    const params = new URLSearchParams({
      page_size: page_size.toString(),
    });

    if (page_token) {
      params.append("page_token", page_token);
    }

    const result = await this.apiRequest(`/marketing/singlesends?${params}`);
    return {
      result: result.result || [],
      _metadata: result._metadata || {},
    };
  }


  // Simplified approach: Use your existing email sending but store campaigns in SendGrid

  async createMailFromForm(
    mailData: CreateMailRequest,
    senderInfo: { email: string; name: string }
  ) {
    try {
      console.log("Creating mail campaign:", mailData);
      console.log("Using sender:", senderInfo);

      // 1. Fetch recipients
      const recipients = await this.getRecipientsByAudienceType(mailData.audience_type);
      if (recipients.length === 0) {
        throw new Error(`No recipients found for audience type: ${mailData.audience_type}`);
      }

      // 2. Handle file uploads
      let imageUrls: string[] = [];
      if (mailData.uploaded_files && mailData.uploaded_files.length > 0) {
        console.log(`📎 Uploading ${mailData.uploaded_files.length} files to S3...`);
        imageUrls = await uploadToS3WithPresignedUrl(mailData.uploaded_files);
        console.log("✅ Files uploaded successfully to S3:", imageUrls);
      }

      // 3. Generate content
      const htmlContent = this.generateHtmlContent(
        mailData.description || "",
        imageUrls,
        senderInfo.name // Pass sender name for email template
      );
      const plainContent = mailData.description;

      // 4. Send emails using dynamic sender
      if (mailData.send_immediately !== false) {
        console.log("📤 Sending emails from:", senderInfo.email);

        const result = await this.sendBulkEmails(
          recipients,
          mailData.subject,
          htmlContent,
          plainContent,
          senderInfo // Pass sender info
        );

        if (!result.success) {
          throw new Error(result.error);
        }

        console.log("✅ Emails sent successfully");

        // 5. Create campaign record for tracking
        let campaign;
        try {
          campaign = await this.createCampaignAfterSending(mailData, result, recipients, imageUrls, senderInfo);
        } catch (campaignError) {
          console.warn("Could not create campaign record:", campaignError.message);
          campaign = { id: `manual_${Date.now()}`, name: mailData.subject };
        }

        return {
          success: true,
          campaign_id: campaign.id,
          message: `Campaign sent successfully to ${recipients.length} recipients from ${senderInfo.email}`,
          recipients_count: recipients.length,
          uploaded_images: imageUrls,
          message_id: result.messageId,
          sender: senderInfo
        };
      } else {
        // Handle drafts/scheduled campaigns
        const campaign = await this.createSimpleSingleSend({
          name: `${mailData.subject} - ${new Date().toISOString()}`,
          subject: mailData.subject,
          htmlContent,
          plainContent,
          categories: ["marketing", mailData.audience_type],
          senderInfo
        });

        if (mailData.schedule_at) {
          await this.scheduleCampaign(campaign.id, new Date(mailData.schedule_at));

          return {
            success: true,
            campaign_id: campaign.id,
            message: `Campaign scheduled for ${recipients.length} recipients`,
            recipients_count: recipients.length,
            scheduled_at: mailData.schedule_at,
            uploaded_images: imageUrls,
            sender: senderInfo
          };
        } else {
          return {
            success: true,
            campaign_id: campaign.id,
            message: `Campaign draft created for ${recipients.length} recipients`,
            recipients_count: recipients.length,
            status: "draft",
            uploaded_images: imageUrls,
            sender: senderInfo
          };
        }
      }
    } catch (error) {
      console.error("❌ Error creating campaign:", error);
      throw error;
    }
  }

  // Create a Simple Single Send without needing contact lists or verified senders

  async createSimpleSingleSend(campaignData: {
    name: string;
    subject: string;
    htmlContent: string;
    plainContent?: string;
    categories?: string[];
    senderInfo?: { email: string; name: string };
  }) {
    try {
      console.log("Creating simple Single Send campaign...");

      const campaignPayload = {
        name: campaignData.name,
        categories: campaignData.categories || ["marketing"],
        email_config: {
          subject: campaignData.subject,
          html_content: campaignData.htmlContent,
          plain_content: campaignData.plainContent || this.stripHtml(campaignData.htmlContent),
          generate_plain_content: !campaignData.plainContent,
          editor: "code"
        },
        send_to: {
          all: false
        }
      };

      console.log("Creating campaign with minimal payload...");

      const campaign = await this.apiRequest("/marketing/singlesends", "POST", campaignPayload);
      console.log("✅ Campaign created successfully:", campaign.id);

      return campaign;

    } catch (error) {
      throw error;
    }
  }



  // Mark campaign as sent (updates the status in SendGrid)
  async markCampaignAsSent(campaignId: string) {
    try {
      // Try to schedule the campaign to "now" which marks it as sent
      console.log(`Marking campaign ${campaignId} as sent...`);

      await this.apiRequest(
        `/marketing/singlesends/${campaignId}/schedule`,
        "PUT",
        { send_at: "now" }
      );

      console.log("✅ Campaign marked as sent in SendGrid");

    } catch (error) {
      console.warn("Could not mark campaign as sent in SendGrid:", error.message);
      // This is not critical - the campaign was created and emails were sent
    }
  }

  // Alternative approach: Create campaign after sending emails
  async createCampaignAfterSending(
    mailData: CreateMailRequest,
    sendResult: any,
    recipients: any[],
    imageUrls: string[],
    senderInfo: { email: string; name: string }
  ) {
    try {
      console.log("📝 Creating campaign record after successful email send...");

      const htmlContent = this.generateHtmlContent(
        mailData.description || "",
        imageUrls,
        senderInfo.name
      );

      const campaign = await this.createSimpleSingleSend({
        name: `${mailData.subject} - ${new Date().toISOString()}`,
        subject: mailData.subject,
        htmlContent,
        plainContent: mailData.description,
        categories: ["marketing", "sent", mailData.audience_type],
        senderInfo
      });

      console.log("✅ Campaign created after sending:", campaign.id);
      return campaign;

    } catch (error) {
      console.error("Could not create campaign record:", error);
      return {
        id: `manual_${Date.now()}`,
        name: mailData.subject
      };
    }
  }
  // Updated method that tries SendGrid first, falls back to database
  async createMailFromFormHybrid(mailData: CreateMailRequest) {
    try {
      console.log("Creating hybrid campaign:", mailData);

      // 1. Get recipients and prepare content (same as before)
      const recipients = await this.getRecipientsByAudienceType(mailData.audience_type);
      if (recipients.length === 0) {
        throw new Error(`No recipients found for audience type: ${mailData.audience_type}`);
      }

      let imageUrls: string[] = [];
      if (mailData.uploaded_files && mailData.uploaded_files.length > 0) {
        imageUrls = await uploadToS3WithPresignedUrl(mailData.uploaded_files);
      }

      const htmlContent = this.generateHtmlContent(mailData.description || "", imageUrls);
      const plainContent = mailData.description;

      let campaign;
      let usedSendGrid = false;

      // 2. Try to create campaign in SendGrid first
      try {
        campaign = await this.createSimpleSingleSend({
          name: `${mailData.subject} - ${new Date().toISOString()}`,
          subject: mailData.subject,
          htmlContent,
          plainContent,
          categories: ["marketing", mailData.audience_type],
        });
        usedSendGrid = true;
        console.log("✅ Using SendGrid campaign:", campaign.id);
      } catch (sgError) {
        console.log("⚠️ SendGrid campaign creation failed, using database fallback");
        // campaign = await this.createDatabaseCampaign({
        //   name: `${mailData.subject} - ${new Date().toISOString()}`,
        //   subject: mailData.subject,
        //   htmlContent,
        //   plainContent,
        //   categories: ["marketing", mailData.audience_type],
        // });
        usedSendGrid = false;
      }

      // 3. Send emails using your existing working method
      if (mailData.send_immediately !== false) {
        const result = await this.sendBulkEmails(recipients, mailData.subject, htmlContent, plainContent);

        if (!result.success) {
          throw new Error(result.error);
        }

        // 4. Update campaign status
        if (usedSendGrid) {
          await this.markCampaignAsSent(campaign.id);
        } else {
          // Update database campaign
          // const campaignRepo = this.entityManager.getRepository(EmailCampaign);
          // await campaignRepo.update(campaign.id, {
          //   status: 'sent',
          //   sent_at: new Date(),
          //   recipients_count: recipients.length
          // });
        }

        return {
          success: true,
          campaign_id: campaign.id,
          method: usedSendGrid ? 'sendgrid' : 'database',
          message: `Campaign sent successfully to ${recipients.length} recipients`,
          recipients_count: recipients.length,
          uploaded_images: imageUrls,
          message_id: result.messageId,
        };
      }

      // Handle draft/scheduled cases...
      return {
        success: true,
        campaign_id: campaign.id,
        method: usedSendGrid ? 'sendgrid' : 'database',
        message: `Campaign draft created for ${recipients.length} recipients`,
        recipients_count: recipients.length,
        status: "draft",
        uploaded_images: imageUrls,
      };

    } catch (error) {
      console.error("Error in hybrid campaign creation:", error);
      throw error;
    }
  }
}