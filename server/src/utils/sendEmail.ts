/**
 * Email Sender Utility
 * 
 * Nodemailer configuration with:
 * - Gmail SMTP setup
 * - HTML email templates
 * - Verification and reset email helpers
 */

import nodemailer, { Transporter } from 'nodemailer';

// =====================================
// INTERFACES
// =====================================

interface EmailOptions {
    to: string;
    subject: string;
    text?: string;
    html?: string;
}

interface EmailResult {
    success: boolean;
    messageId?: string;
    error?: string;
}

// =====================================
// TRANSPORTER CONFIGURATION
// =====================================

/**
 * Create email transporter
 * Uses Gmail SMTP by default, configurable via environment
 */
const createTransporter = (): Transporter => {
    return nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT || '587', 10),
        secure: false, // true for 465, false for other ports
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD,
        },
    });
};

// =====================================
// EMAIL SENDER
// =====================================

/**
 * Send email using Nodemailer
 * 
 * @param options - Email options (to, subject, text, html)
 * @returns Result with success status and message ID
 * 
 * @example
 * await sendEmail({
 *   to: 'user@example.com',
 *   subject: 'Welcome to Dayflow',
 *   html: '<h1>Welcome!</h1>',
 * });
 */
export const sendEmail = async (options: EmailOptions): Promise<EmailResult> => {
    try {
        const transporter = createTransporter();

        const mailOptions = {
            from: `"Dayflow HRMS" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
            to: options.to,
            subject: options.subject,
            text: options.text,
            html: options.html,
        };

        const info = await transporter.sendMail(mailOptions);

        console.log('📧 Email sent:', info.messageId);

        return {
            success: true,
            messageId: info.messageId,
        };
    } catch (error) {
        console.error('❌ Email sending failed:', error);

        return {
            success: false,
            error: error instanceof Error ? error.message : 'Failed to send email',
        };
    }
};

// =====================================
// EMAIL TEMPLATES
// =====================================

/**
 * Base HTML email template
 */
const baseTemplate = (content: string): string => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dayflow HRMS</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f8fafc;
    }
    .container {
      background-color: #ffffff;
      border-radius: 12px;
      padding: 32px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }
    .header {
      text-align: center;
      margin-bottom: 24px;
    }
    .logo {
      font-size: 28px;
      font-weight: 700;
      color: #6366f1;
      text-decoration: none;
    }
    .content {
      margin-bottom: 24px;
    }
    .button {
      display: inline-block;
      padding: 14px 32px;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      color: #ffffff !important;
      text-decoration: none;
      border-radius: 8px;
      font-weight: 600;
      text-align: center;
      margin: 16px 0;
    }
    .button:hover {
      opacity: 0.9;
    }
    .footer {
      text-align: center;
      color: #64748b;
      font-size: 12px;
      margin-top: 24px;
      padding-top: 24px;
      border-top: 1px solid #e2e8f0;
    }
    .highlight {
      background-color: #f1f5f9;
      padding: 16px;
      border-radius: 8px;
      margin: 16px 0;
    }
    .code {
      font-family: monospace;
      font-size: 24px;
      font-weight: 700;
      color: #6366f1;
      letter-spacing: 4px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <span class="logo">🌊 Dayflow HRMS</span>
    </div>
    <div class="content">
      ${content}
    </div>
    <div class="footer">
      <p>This email was sent by Dayflow HRMS.</p>
      <p>If you didn't request this, please ignore this email.</p>
      <p>&copy; ${new Date().getFullYear()} Dayflow HRMS. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
`;

/**
 * Email verification template
 */
export const verificationEmailTemplate = (
    name: string,
    verificationUrl: string
): string => {
    const content = `
    <h2>Welcome to Dayflow HRMS! 🎉</h2>
    <p>Hi <strong>${name}</strong>,</p>
    <p>Thanks for signing up! Please verify your email address to get started.</p>
    <p style="text-align: center;">
      <a href="${verificationUrl}" class="button">Verify Email Address</a>
    </p>
    <p>Or copy and paste this link in your browser:</p>
    <div class="highlight">
      <a href="${verificationUrl}" style="word-break: break-all; color: #6366f1;">${verificationUrl}</a>
    </div>
    <p>This link will expire in 24 hours.</p>
  `;
    return baseTemplate(content);
};

/**
 * Password reset template
 */
export const passwordResetTemplate = (
    name: string,
    resetUrl: string
): string => {
    const content = `
    <h2>Password Reset Request 🔐</h2>
    <p>Hi <strong>${name}</strong>,</p>
    <p>We received a request to reset your password. Click the button below to create a new password:</p>
    <p style="text-align: center;">
      <a href="${resetUrl}" class="button">Reset Password</a>
    </p>
    <p>Or copy and paste this link in your browser:</p>
    <div class="highlight">
      <a href="${resetUrl}" style="word-break: break-all; color: #6366f1;">${resetUrl}</a>
    </div>
    <p><strong>This link will expire in 1 hour.</strong></p>
    <p>If you didn't request a password reset, please ignore this email or contact support if you have concerns.</p>
  `;
    return baseTemplate(content);
};

/**
 * Leave approval notification template
 */
export const leaveApprovalTemplate = (
    name: string,
    status: 'approved' | 'rejected',
    leaveType: string,
    startDate: string,
    endDate: string,
    comments?: string
): string => {
    const statusColor = status === 'approved' ? '#10b981' : '#ef4444';
    const statusText = status === 'approved' ? 'Approved ✅' : 'Rejected ❌';

    const content = `
    <h2>Leave Request ${statusText}</h2>
    <p>Hi <strong>${name}</strong>,</p>
    <p>Your leave request has been <strong style="color: ${statusColor};">${status}</strong>.</p>
    <div class="highlight">
      <p><strong>Leave Type:</strong> ${leaveType}</p>
      <p><strong>From:</strong> ${startDate}</p>
      <p><strong>To:</strong> ${endDate}</p>
      ${comments ? `<p><strong>Comments:</strong> ${comments}</p>` : ''}
    </div>
    <p>Log in to your Dayflow HRMS account to view more details.</p>
  `;
    return baseTemplate(content);
};

/**
 * Salary processed notification template
 */
export const salaryProcessedTemplate = (
    name: string,
    month: string,
    year: number,
    netSalary: string
): string => {
    const content = `
    <h2>Salary Processed 💰</h2>
    <p>Hi <strong>${name}</strong>,</p>
    <p>Your salary for <strong>${month} ${year}</strong> has been processed.</p>
    <div class="highlight">
      <p style="text-align: center; font-size: 24px;">
        <strong>Net Salary: ${netSalary}</strong>
      </p>
    </div>
    <p>Log in to your Dayflow HRMS account to download your salary slip.</p>
  `;
    return baseTemplate(content);
};

/**
 * Welcome email template
 */
export const welcomeEmailTemplate = (
    name: string,
    loginUrl: string
): string => {
    const content = `
    <h2>Welcome to the Team! 🎉</h2>
    <p>Hi <strong>${name}</strong>,</p>
    <p>Your account has been created and verified successfully. Welcome to Dayflow HRMS!</p>
    <p>You can now log in and start using the platform:</p>
    <p style="text-align: center;">
      <a href="${loginUrl}" class="button">Login to Dayflow</a>
    </p>
    <p>If you have any questions, feel free to reach out to your HR team.</p>
  `;
    return baseTemplate(content);
};

// =====================================
// HELPER FUNCTIONS
// =====================================

/**
 * Send verification email
 */
export const sendVerificationEmail = async (
    email: string,
    name: string,
    token: string
): Promise<EmailResult> => {
    const verificationUrl = `${process.env.CLIENT_URL}/verify-email/${token}`;

    return sendEmail({
        to: email,
        subject: 'Verify Your Email - Dayflow HRMS',
        html: verificationEmailTemplate(name, verificationUrl),
    });
};

/**
 * Send password reset email
 */
export const sendPasswordResetEmail = async (
    email: string,
    name: string,
    token: string
): Promise<EmailResult> => {
    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${token}`;

    return sendEmail({
        to: email,
        subject: 'Reset Your Password - Dayflow HRMS',
        html: passwordResetTemplate(name, resetUrl),
    });
};

/**
 * Send leave status notification
 */
export const sendLeaveNotification = async (
    email: string,
    name: string,
    status: 'approved' | 'rejected',
    leaveType: string,
    startDate: string,
    endDate: string,
    comments?: string
): Promise<EmailResult> => {
    return sendEmail({
        to: email,
        subject: `Leave Request ${status === 'approved' ? 'Approved' : 'Rejected'} - Dayflow HRMS`,
        html: leaveApprovalTemplate(name, status, leaveType, startDate, endDate, comments),
    });
};

export default {
    sendEmail,
    sendVerificationEmail,
    sendPasswordResetEmail,
    sendLeaveNotification,
    verificationEmailTemplate,
    passwordResetTemplate,
    leaveApprovalTemplate,
    salaryProcessedTemplate,
    welcomeEmailTemplate,
};
