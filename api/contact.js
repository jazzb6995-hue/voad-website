const { Resend } = require('resend');

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).end();

  // Visitor text goes into HTML: cap the length and escape it.
  const clean = v => String(v || '').trim().slice(0, 5000);
  const esc = v => v.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const [name, email, phone, projectType, location, message] =
    ['name', 'email', 'phone', 'projectType', 'location', 'message'].map(k => clean((req.body || {})[k]));

  if (!name || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || !message) {
    return res.status(400).json({ error: 'Name, email and message are required.' });
  }

  const resend = new Resend(process.env.RESEND_API_KEY);

  const font = "font-family:'DM Sans',Helvetica,Arial,sans-serif;";
  const tel = phone.replace(/[^\d+]/g, '');
  const rows = [
    ['Email', `<a href="mailto:${esc(email)}" style="color:#B85C38;text-decoration:none;">${esc(email)}</a>`],
    ['Phone', tel && `<a href="tel:${tel}" style="color:#B85C38;text-decoration:none;">${esc(phone)}</a>`],
    ['Project type', esc(projectType)],
    ['Location', esc(location)],
  ].filter(r => r[1]).map(([label, value]) => `
        <tr>
          <td style="${font}padding:12px 0;border-bottom:1px solid #EEE9E3;color:#8A827A;font-size:13px;width:120px;vertical-align:top;">${label}</td>
          <td style="${font}padding:12px 0;border-bottom:1px solid #EEE9E3;color:#1C1A18;font-size:15px;">${value}</td>
        </tr>`).join('');
  const button = (href, text, bg) => `<a href="${href}" style="${font}display:inline-block;margin:0 8px 8px 0;padding:13px 24px;background:${bg};color:#ffffff;font-size:13px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;text-decoration:none;">${text}</a>`;

  const html = `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F1ED;">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;">
        <tr><td style="${font}background:#1C1A18;padding:24px 32px;">
          <div style="color:#ffffff;font-size:22px;font-weight:bold;letter-spacing:10px;">VOAD</div>
          <div style="color:#A89F95;font-size:10px;letter-spacing:3px;margin-top:4px;">ARCHITECTURE &amp; INTERIORS</div>
        </td></tr>
        <tr><td style="padding:32px;">
          <div style="${font}color:#B85C38;font-size:11px;font-weight:bold;letter-spacing:2px;">NEW ENQUIRY</div>
          <div style="${font}color:#1C1A18;font-size:26px;margin:8px 0 20px;">${esc(name)}</div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}
          </table>
          <div style="${font}color:#8A827A;font-size:13px;margin:24px 0 8px;">Message</div>
          <div style="${font}background:#F8F6F3;border-left:3px solid #B85C38;padding:16px 20px;color:#1C1A18;font-size:15px;line-height:1.7;">${esc(message).replace(/\n/g, '<br>')}</div>
          <div style="margin-top:24px;">${button('mailto:' + esc(email), 'Reply by email', '#B85C38')}${tel ? button('tel:' + tel, 'Call', '#1C1A18') : ''}</div>
        </td></tr>
        <tr><td style="${font}border-top:1px solid #EEE9E3;padding:16px 32px;color:#A89F95;font-size:12px;">
          Sent from the contact form on <a href="https://www.voad.in" style="color:#A89F95;">www.voad.in</a>
        </td></tr>
      </table>
    </td></tr>
  </table>`;

  // NOTIFICATION_EMAIL may hold several addresses separated by commas.
  const toEmail = (process.env.NOTIFICATION_EMAIL || 'jash.bavishi1@gmail.com').split(',').map(e => e.trim()).filter(Boolean);

  try {
    const { data, error } = await resend.emails.send({
      from:    'VOAD Website <onboarding@resend.dev>',
      to:      toEmail,
      replyTo: email,
      subject: `New Enquiry from ${name.replace(/\s+/g, ' ')}, VOAD`,
      html
    });
    if (error) {
      console.error('Resend error:', JSON.stringify(error));
      return res.status(500).json({ error: 'Failed to send email. Please try again.' });
    }
    res.json({ ok: true });
  } catch (e) {
    console.error('Resend exception:', e);
    res.status(500).json({ error: 'Failed to send email. Please try again.' });
  }
};
