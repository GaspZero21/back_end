"use strict";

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
  // ─── DEV fallback ────────────────────────────────────────
  if (!process.env.BREVO_API_KEY) {
    console.log("\n─── [DEV] Password Reset Email ─────────────────────");
    console.log(`  To:   ${toEmail}`);
    console.log(`  Link: ${resetUrl}`);
    console.log("────────────────────────────────────────────────────\n");
    return;
  }

  // ─── Send via Brevo HTTP API (not SMTP — works on Railway) ──
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": process.env.BREVO_API_KEY,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: {
        name: "GaspZero",
        email: process.env.MAIL_USER,
      },
      to: [{ email: toEmail, name: userName }],
      subject: "Reset your GaspZero password",
      htmlContent: buildHtml(userName, resetUrl),
      textContent: `Hi ${userName},\n\nYou requested a password reset.\n\n${resetUrl}\n\nValid for 1 hour. If you did not request this, ignore this email.`,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    console.error("[Brevo] Failed to send email:", JSON.stringify(err));
    throw Object.assign(new Error(`Email delivery failed: ${err.message || response.statusText}`), { status: 502 });
  }

  console.log(`[Brevo] Password reset email sent to ${toEmail}`);
}

module.exports = { sendPasswordReset };
