// The look of VoiceUp's emails, in the HM theme. Tables and inline styles because Outlook ignores most other CSS
const FONT = "font-family:'Frutiger LT Arabic','IBM Plex Sans','Segoe UI',Arial,sans-serif"
const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!)

export interface EmailContent {
  heading: string
  /** Complaint number, shown large */
  reference?: string
  text?: string
  button?: { label: string; url: string }
  /** Red marker instead of tan */
  urgent?: boolean
}

/** "New message on WC-ABCD1234" → heading "New message", reference "WC-ABCD1234" */
export function alertContent(title: string, url: string): EmailContent {
  const reference = title.match(/WC-[A-Z0-9]+/)?.[0]
  const rest = title.replace(reference ?? '', '').replace(/\s+/g, ' ').replace(/^[:\s]+|(\son)?[:\s]*$/g, '')
  return {
    heading: rest.charAt(0).toUpperCase() + rest.slice(1),
    reference,
    button: { label: 'Open in VoiceUp', url },
    urgent: /^(Critical|Escalated)/.test(title),
  }
}

export function emailHtml({ heading, reference, text, button, urgent }: EmailContent, appUrl: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(heading)}</title></head>
<body style="margin:0;padding:0;background:#f5ede3">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f5ede3"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 4px 20px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:10px"><img src="${esc(appUrl)}/apple-touch-icon.png" width="32" height="32" alt="" style="display:block;border:0;border-radius:7px"></td>
<td style="${FONT};font-size:18px;font-weight:600;color:#1d1b17;padding-right:12px">VoiceUp</td>
<td style="${FONT};font-size:20px;font-weight:800;color:#1d1b17;border-left:1px solid #d4b38b;padding-left:12px">&frac12;M</td>
</tr></table></td></tr>
<tr><td bgcolor="#84c6b2" style="height:10px;line-height:10px;font-size:0;border-radius:14px 14px 0 0">&nbsp;</td></tr>
<tr><td bgcolor="#ffffff" style="padding:36px 32px 38px;border-radius:0 0 14px 14px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td width="6" bgcolor="${urgent ? '#c2564a' : '#d4b38b'}" style="width:6px;border-radius:3px;font-size:0">&nbsp;</td>
<td style="${FONT};font-size:28px;line-height:34px;font-weight:800;color:#1d1b17;padding-left:14px">${esc(heading)}</td>
</tr></table>
${reference ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:26px"><tr><td bgcolor="#d8eae1" style="padding:18px 20px;border-radius:10px">
<div style="${FONT};font-size:13px;line-height:18px;color:#1d1b17">Complaint number</div>
<div style="${FONT};font-size:24px;line-height:32px;font-weight:700;letter-spacing:1px;color:#1d1b17">${esc(reference)}</div>
</td></tr></table>` : ''}
${text ? `<p style="${FONT};font-size:16px;line-height:25px;color:#1d1b17;margin:22px 0 0">${esc(text)}</p>` : ''}
${button ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:28px"><tr><td bgcolor="#84c6b2" style="border-radius:9px"><a href="${esc(button.url)}" style="${FONT};display:inline-block;padding:14px 26px;font-size:16px;font-weight:600;color:#1d1b17;text-decoration:none">${esc(button.label)}</a></td></tr></table>` : ''}
</td></tr></table>
</td></tr></table>
</body></html>`
}
