import { SITE } from '../data/site';

export type AssistanceType = 'Mobile Call-Out' | 'Roadside Breakdown';
export type UrgencyLevel = 'Normal' | 'Soon (Next 1–2 Days)' | 'Urgent / Stranded Now';

export interface BookingFormData {
  service: string;
  assistanceType: AssistanceType | '';
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: string;
  locationArea: string;
  urgency: UrgencyLevel | '';
  preferredDateTime: string;
  issueDescription: string;
  customerName: string;
  customerPhone: string;
}

export function createEmptyBookingData(initialService = ''): BookingFormData {
  return {
    service: initialService,
    assistanceType: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '',
    locationArea: '',
    urgency: '',
    preferredDateTime: '',
    issueDescription: '',
    customerName: '',
    customerPhone: '',
  };
}

export function formatBookingSummary(data: BookingFormData): string {
  const vehicleParts = [data.vehicleYear.trim(), data.vehicleMake.trim(), data.vehicleModel.trim()].filter(Boolean);
  const vehicleLine = vehicleParts.length > 0 ? vehicleParts.join(' ') : 'Not specified';

  const lines: string[] = [
    `Hi ${SITE.businessName}, I would like to book / inquire about a service.`,
    '',
    `Service: ${data.service.trim() || 'General Inquiry'}`,
    `Assistance Type: ${data.assistanceType.trim() || 'To be confirmed'}`,
    `Vehicle: ${vehicleLine}`,
    `Location / Area: ${data.locationArea.trim() || SITE.location.display}`,
    `Urgency: ${data.urgency.trim() || 'Normal'}`,
  ];

  if (data.preferredDateTime.trim()) {
    lines.push(`Preferred Time: ${data.preferredDateTime.trim()}`);
  }

  if (data.issueDescription.trim()) {
    lines.push(`Issue / Symptoms: ${data.issueDescription.trim()}`);
  }

  if (data.customerName.trim()) {
    lines.push(`Name: ${data.customerName.trim()}`);
  }

  if (data.customerPhone.trim()) {
    lines.push(`Phone: ${data.customerPhone.trim()}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppBookingUrl(phoneE164: string, data: BookingFormData): string {
  const cleanPhone = phoneE164.replace(/[^\d]/g, '') || SITE.phones.primary.e164;
  const summary = formatBookingSummary(data);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(summary)}`;
}

/*
// Optional future webhook integration for CRM / email notifications.
// Uncomment and configure PUBLIC_BOOKING_WEBHOOK_URL when a backend endpoint is ready.
export async function submitBookingWebhook(data: BookingFormData): Promise<boolean> {
  const endpoint = import.meta.env.PUBLIC_BOOKING_WEBHOOK_URL;
  if (!endpoint) return false;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      business: SITE.businessName,
      submittedAt: new Date().toISOString(),
      ...data,
    }),
  });
  return response.ok;
}
*/
