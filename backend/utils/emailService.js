// Mock/Logger Email Service
// Ready to be integrated with nodemailer or any transactional email service (SendGrid, Mailgun)

const sendMockEmail = async ({ to, subject, text, html }) => {
  console.log('=====================================================');
  console.log(`[Email Sent] To: ${to}`);
  console.log(`[Email Sent] Subject: ${subject}`);
  console.log(`[Email Sent] Body:\n${text}`);
  console.log('=====================================================');
  return { success: true, messageId: 'mock-id-12345' };
};

const sendWelcomeEmail = async (email, name) => {
  const subject = 'Welcome to SecureAuth MERN!';
  const text = `Hi ${name},\n\nYour account has been successfully created. Thank you for signing up!\n\nBest regards,\nSecureAuth Team`;
  const html = `
    <div style="font-family: sans-serif; padding: 20px; color: #333;">
      <h2>Welcome, ${name}!</h2>
      <p>Your account has been successfully created on SecureAuth MERN.</p>
      <p>We are excited to have you join our secure community.</p>
      <br />
      <p>Best regards,<br /><strong>SecureAuth MERN Team</strong></p>
    </div>
  `;

  return await sendMockEmail({ to: email, subject, text, html });
};

const send2FAEnabledEmail = async (email, name) => {
  const subject = '2FA Enabled - SecureAuth MERN';
  const text = `Hi ${name},\n\nTwo-Factor Authentication has been successfully enabled on your account. If you did not perform this action, please secure your account immediately.\n\nBest regards,\nSecureAuth Team`;
  const html = `
    <div style="font-family: sans-serif; padding: 20px; color: #333;">
      <h2>2FA Enabled Successfully</h2>
      <p>Hi ${name},</p>
      <p>Two-Factor Authentication is now active on your account. You will need to provide your authenticator passcode upon logging in.</p>
      <p style="color: #d9534f; font-weight: bold;">If you did not request this, please change your password and contact security immediately.</p>
      <br />
      <p>Best regards,<br /><strong>SecureAuth MERN Team</strong></p>
    </div>
  `;

  return await sendMockEmail({ to: email, subject, text, html });
};

module.exports = {
  sendWelcomeEmail,
  send2FAEnabledEmail,
};
