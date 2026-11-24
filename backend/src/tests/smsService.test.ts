import { sendOtpSms, isTwilioConfigured } from '../utils/smsService';
import twilio from 'twilio';

jest.mock('twilio');

describe('smsService', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    delete process.env.TWILIO_ACCOUNT_SID;
    delete process.env.TWILIO_AUTH_TOKEN;
    delete process.env.TWILIO_PHONE_NUMBER;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test('falls back to demo mode when Twilio env vars are missing', async () => {
    expect(isTwilioConfigured()).toBe(false);
    const result = await sendOtpSms('9876543210', '123456');
    expect(result).toEqual({
      sent: false,
      provider: 'demo'
    });
  });

  test('sends SMS via Twilio when env vars are configured', async () => {
    process.env.TWILIO_ACCOUNT_SID = 'AC_TEST_SID';
    process.env.TWILIO_AUTH_TOKEN = 'TEST_AUTH_TOKEN';
    process.env.TWILIO_PHONE_NUMBER = '+1234567890';

    expect(isTwilioConfigured()).toBe(true);

    const mockCreate = jest.fn().mockResolvedValue({ sid: 'SM_TEST_SID' });
    (twilio as unknown as jest.Mock).mockReturnValue({
      messages: {
        create: mockCreate
      }
    });

    const result = await sendOtpSms('9876543210', '654321');
    expect(result).toEqual({
      sent: true,
      provider: 'twilio'
    });
    expect(mockCreate).toHaveBeenCalledWith({
      body: 'Your DrinkIt 21+ verification OTP is 654321. Valid for 5 minutes. Do not share this code.',
      from: '+1234567890',
      to: '+919876543210'
    });
  });

  test('catches Twilio error and falls back to demo mode without crashing', async () => {
    process.env.TWILIO_ACCOUNT_SID = 'AC_TEST_SID';
    process.env.TWILIO_AUTH_TOKEN = 'TEST_AUTH_TOKEN';
    process.env.TWILIO_PHONE_NUMBER = '+1234567890';

    const mockCreate = jest.fn().mockRejectedValue(new Error('Unverified trial number'));
    (twilio as unknown as jest.Mock).mockReturnValue({
      messages: {
        create: mockCreate
      }
    });

    const result = await sendOtpSms('9876543210', '999888');
    expect(result.sent).toBe(false);
    expect(result.provider).toBe('demo');
    expect(result.error).toContain('Unverified trial number');
  });
});
