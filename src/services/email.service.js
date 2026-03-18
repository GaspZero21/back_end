"use strict";

function buildHtml(userName, otp) {
  return `
    <p>Hi <strong>${userName}</strong>,</p>
    <p>You requested a password reset. Use the code below — it expires in <strong>15 minutes</strong>.</p>
    <p style="margin:24px 0;text-align:center">
      <span style="font-size:36px;font-weight:800;letter-spacing:8px;color:#22c55e">${otp}</span>
    </p>
    <p style="color:#888;font-size:12px">If you did not request this, you can safely ignore this email.</p>
  `;
}

async function sendPasswordReset(toEmail, userName, otp) {
  // ─── DEV fallback ────────────────────────────────────────
  if (!process.env.BREVO_API_KEY) {
    console.log("\n─── [DEV] Password Reset OTP ────────────────────────");
    console.log(`  To:  ${toEmail}`);
    console.log(`  OTP: ${otp}`);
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
      subject: "Your GaspZero password reset code",
      htmlContent: buildHtml(userName, otp),
      textContent: `Hi ${userName},\n\nYour password reset code is: ${otp}\n\nValid for 15 minutes. If you did not request this, ignore this email.`,
      trackOpens: false,
      trackClicks: false,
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
