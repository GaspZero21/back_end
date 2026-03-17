"use strict";

const nodemailer = require("nodemailer");

function buildHtml(userName, resetUrl) {
  return `
    <p>Hi <strong>${userName}</strong>,</p>
    <p>You requested a password reset. Click the button below — the link is valid for <strong>1 hour</strong>.</p>
    <p style="margin:24px 0">
      <a href="${resetUrl}" style="background:#22c55e;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold">
        Reset Password
      </a>
    </p>
    <p>Or copy this link: <a href="${resetUrl}">${resetUrl}</a></p>
    <p style="color:#888;font-size:12px">If you did not request this, you can safely ignore this email.</p>
  `;
}

async function sendPasswordReset(toEmail, userName, resetUrl) {
  // ─── DEV fallback (no SMTP configured) ──────────────────
  if (!process.env.MAIL_USER || !process.env.MAIL_PASS) {
    console.log("\n─── [DEV] Password Reset Email ─────────────────────");
    console.log(`  To:   ${toEmail}`);
    console.log(`  Link: ${resetUrl}`);
    console.log("────────────────────────────────────────────────────\n");
    return;
  }

  // ─── Send via SMTP (Gmail App Password) ─────────────────
  const transporter = nodemailer.createTransport({
    host: process.env.MAIL_HOST || "smtp.gmail.com",
    port: parseInt(process.env.MAIL_PORT, 10) || 587,
    secure: process.env.MAIL_SECURE === "true",
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM || `GaspZero <${process.env.MAIL_USER}>`,
    to: toEmail,
    subject: "Reset your GaspZero password",
    text: `Hi ${userName},\n\nYou requested a password reset. Click the link below (valid for 1 hour):\n\n${resetUrl}\n\nIf you did not request this, ignore this email.`,
    html: buildHtml(userName, resetUrl),
  });

  console.log(`[Mail] Password reset email sent to ${toEmail}`);
}

module.exports = { sendPasswordReset };
