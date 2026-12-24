const htmlEntities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => htmlEntities[character])
}

export function renderContactEmail(values: Record<string, unknown>) {
  const name = escapeHtml(String(values.name ?? ''))
  const email = String(values.email ?? '')
  const emailLink = encodeURIComponent(email).replace('%40', '@')
  const message = escapeHtml(String(values.message ?? '')).replace(/\r\n|\r|\n/g, '<br>')

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>New contact message</title>
</head>
<body style="margin:0;background-color:#eef2f6;color:#182230;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#eef2f6;">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border:1px solid #dce4ec;border-radius:16px;">
          <tr>
            <td style="padding:28px 24px;background-color:#13253b;border-radius:15px 15px 0 0;">
              <p style="margin:0 0 8px;color:#b7d7f9;font-size:13px;line-height:20px;">Vishal Pawar · Portfolio</p>
              <h1 style="margin:0;color:#ffffff;font-size:26px;line-height:34px;">New contact message</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;overflow-wrap:anywhere;">
              <p style="margin:0 0 4px;color:#526276;font-size:13px;font-weight:bold;line-height:20px;">Name</p>
              <p style="margin:0 0 16px;font-size:16px;line-height:24px;">${name}</p>
              <p style="margin:0 0 4px;color:#526276;font-size:13px;font-weight:bold;line-height:20px;">Email</p>
              <p style="margin:0 0 22px;font-size:16px;line-height:24px;"><a href="mailto:${emailLink}" style="color:#1459a3;text-decoration:underline;">${escapeHtml(email)}</a></p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f3f7fb;border:1px solid #dce7f1;border-radius:10px;">
                <tr>
                  <td style="padding:16px;overflow-wrap:anywhere;">
                    <h2 style="margin:0 0 8px;color:#526276;font-size:13px;line-height:20px;">Message</h2>
                    <p style="margin:0;font-size:16px;line-height:26px;">${message}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}
