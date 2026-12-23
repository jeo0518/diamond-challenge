// Sending email. On the live site it uses Resend (resend.com, free tier) when
// RESEND_API_KEY is set. Without a key (e.g. on your Mac), emails are printed
// to the terminal running the app instead, so everything still works for testing.
//
// Sending never throws: a failed email is logged, and the action that triggered
// it (placing an order, resetting a password) still succeeds.

export type Email = { to: string; subject: string; text: string; html: string };

export async function sendEmail(email: Email): Promise<{ ok: boolean; mode: "resend" | "console" }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim() || "GroupGrub <onboarding@resend.dev>";

  if (!apiKey) {
    // Development: print the email so you can click links in it.
    console.log(
      `\n──── [email not sent: no RESEND_API_KEY] ────\nTo: ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n─────────────────────────────────────────────\n`,
    );
    return { ok: true, mode: "console" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [email.to], subject: email.subject, text: email.text, html: email.html }),
    });
    if (!res.ok) {
      console.error(`[email] Resend refused the email (${res.status}): ${(await res.text()).slice(0, 300)}`);
      return { ok: false, mode: "resend" };
    }
    return { ok: true, mode: "resend" };
  } catch (e) {
    console.error("[email] Couldn't reach Resend:", (e as Error).message);
    return { ok: false, mode: "resend" };
  }
}

/** Escape text for use inside the HTML version of an email. */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * Builds a simple email from paragraphs and an optional button.
 * Keeps the text and HTML versions saying exactly the same thing.
 */
export function buildEmail(to: string, subject: string, paragraphs: string[], button?: { label: string; url: string }): Email {
  const text = [...paragraphs, ...(button ? [`${button.label}: ${button.url}`] : []), "— GroupGrub"].join("\n\n");
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.5;color:#111827;max-width:560px">
${paragraphs.map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`).join("\n")}
${button ? `<p><a href="${escapeHtml(button.url)}" style="display:inline-block;background:#ea580c;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">${escapeHtml(button.label)}</a></p>` : ""}
<p style="color:#6b7280;font-size:13px">— GroupGrub</p></div>`;
  return { to, subject, text, html };
}
