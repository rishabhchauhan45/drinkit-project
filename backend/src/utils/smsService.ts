import twilio from 'twilio';

export interface SendOtpSmsResult {
  sent: boolean;
  provider: 'twilio' | 'demo';
  error?: string;
}

/**
 * Checks if all required Twilio credentials are present and non-empty.
 */
export function isTwilioConfigured(): boolean {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const rawFrom = process.env.TWILIO_PHONE_NUMBER?.trim();
  const fromNumber = rawFrom && !rawFrom.startsWith('+')
    ? (rawFrom.length === 10 ? `+91${rawFrom}` : `+${rawFrom}`)
    : rawFrom;
  return Boolean(accountSid && authToken && fromNumber);
}

/**
 * Dispatches an Aadhaar verification OTP via Twilio SMS with automatic fallback to console/demo mode.
 *
 * @param mobile - 10-digit Indian mobile number
 * @param otp - 6-digit verification OTP
 */
export async function sendOtpSms(
  mobile: string,
  otp: string
): Promise<SendOtpSmsResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const rawFrom = process.env.TWILIO_PHONE_NUMBER?.trim();
  const fromNumber = rawFrom && !rawFrom.startsWith('+')
    ? (rawFrom.length === 10 ? `+91${rawFrom}` : `+${rawFrom}`)
    : rawFrom;

  // Format 10-digit Indian numbers to E.164 (+91${mobile})
  const cleanMobile = mobile.replace(/\D+/g, '').slice(-10);
  const formattedMobile = `+91${cleanMobile}`;
  const messageBody = `Your DrinkIt 21+ verification OTP is ${otp}. Valid for 5 minutes. Do not share this code.`;

  // If all 3 Twilio env vars are present and non-empty, initialize client and send SMS
  if (accountSid && authToken && fromNumber) {
    try {
      const client = twilio(accountSid, authToken);
      await client.messages.create({
        body: messageBody,
        from: fromNumber,
        to: formattedMobile
      });
      console.log(`📱 [Twilio SMS] Dispatched OTP to ${formattedMobile}`);
      return { sent: true, provider: 'twilio' };
    } catch (err: any) {
      console.error(`⚠️ [Twilio SMS] Dispatch failed to ${formattedMobile}:`, err?.message || err);
      console.log(`\n======================================================`);
      console.log(`🔐 [AADHAAR e-KYC OTP FALLBACK] Mobile: ${formattedMobile}`);
      console.log(`👉 6-DIGIT OTP: [ ${otp} ] (Valid 5 Minutes)`);
      console.log(`======================================================\n`);
      return { sent: false, provider: 'demo', error: err?.message || String(err) };
    }
  }

  // If Twilio env vars are missing, log OTP to console and return demo provider
  console.log(`\n======================================================`);
  console.log(`🔐 [AADHAAR e-KYC OTP (Demo Mode)] Mobile: ${formattedMobile}`);
  console.log(`👉 6-DIGIT OTP: [ ${otp} ] (Valid 5 Minutes)`);
  console.log(`======================================================\n`);

  return { sent: false, provider: 'demo' };
}
