export class CreateWebinarDto {
  type: string;
  title: string;
  description?: string;
  startDate: string;
  timeZone: string;
  status?: string;
  totalParticipants?: number;
  totalDurationInMinutes?: number;
  totalFees?: number;
  totalServicesFees?: number;

  // New fields
  audienceTypes?: string[];
  professions?: string[];
  assets?: string[];
  businessName?: string;
  brandLogo?: string;
  adDurationInDays?: number;
  banner?: string;
  theme?: string;
  fontStyle?: string;
  agenda?: string;
  faqs?: Array<{ question: string; answer: string }>;
  callToAction?: string;
  callToActionUrl?: string;
}

export class UpdateWebinarDto {
  type?: string;
  title?: string;
  mediaFile?: string;
  description?: string;
  startDate?: string;
  status?: string;

  // New fields
  audienceTypes?: string[];
  professions?: string[];
  assets?: string[];
  businessName?: string;
  brandLogo?: string;
  adDurationInDays?: number;
  banner?: string;
  theme?: string;
  fontStyle?: string;
  agenda?: string[];
  faqs?: Array<{ question: string; answer: string }>;
  callToAction?: string;
  totalParticipants?: number;
  totalDurationInMinutes?: number;
  totalFees?: number;
  totalServicesFees?: number;
}
