"use strict";

const { Resend } = require("resend");

async function sendPasswordReset(toEmail, userName, resetUrl) {
  if (!process.env.RESEND_API_KEY) {
    console.log("\n─── [DEV] Password Reset Email ─────────────────────");
    console.log(`  To:   ${toEmail}`);
    console.log(`  Link: ${resetUrl}`);
    console.log("────────────────────────────────────────────────────\n");
    return;
  }

  const resend = new Resend(process.env.RESEND_API_KEY);

  const { data, error } = await resend.emails.send({
    from: process.env.MAIL_FROM || "GaspZero <onboarding@resend.dev>",
    to: toEmail,
    subject: "Reset your GaspZero password",
    text: `Hi ${userName},\n\nYou requested a password reset. Click the link below (valid for 1 hour):\n\n${resetUrl}\n\nIf you did not request this, ignore this email.`,
    html: `
      <p>Hi <strong>${userName}</strong>,</p>
      <p>You requested a password reset. Click the button below — the link is valid for <strong>1 hour</strong>.</p>
      <p style="margin:24px 0">
        <a href="${resetUrl}" style="background:#22c55e;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold">
          Reset Password
        </a>
      </p>
      <p>Or copy this link: <a href="${resetUrl}">${resetUrl}</a></p>
      <p style="color:#888;font-size:12px">If you did not request this, you can safely ignore this email.</p>
    `,
  });

  if (error) {
    console.error('[Resend] Failed to send email:', JSON.stringify(error));
    throw Object.assign(new Error(`Email delivery failed: ${error.message}`), { status: 502 });
  }

  console.log('[Resend] Email sent, id:', data?.id);
}

module.exports = { sendPasswordReset };
