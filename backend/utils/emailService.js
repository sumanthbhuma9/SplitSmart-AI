const nodemailer = require("nodemailer");

/**
 * Send an email using the configured SMTP server
 * @param {Object} options - Email options
 * @param {string} options.email - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.message - Plain text email body
 * @param {string} [options.html] - HTML email body (optional)
 */
const sendEmail = async (options) => {
  // Create a transporter using SMTP settings from environment variables
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: false, // false for 587, true for 465
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  // Construct the email message
  const message = {
    from: `SplitSmart AI <${process.env.SMTP_FROM}>`,
    to: options.email,
    subject: options.subject,
    text: options.message,
    html: options.html,
  };

  // Send the email
  const info = await transporter.sendMail(message);
  console.log("✉️ Email sent to %s: %s", options.email, info.messageId);
};

module.exports = sendEmail;
