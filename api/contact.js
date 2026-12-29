module.exports = async function handler(req, res) {
  function respond(status, obj) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.end(JSON.stringify(obj));
  }

  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  if (req.method !== 'POST') {
    return respond(405, { error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const { name, email, reference, message } = body;

    if (!name || !email || !message) {
      return respond(400, { error: 'Name, email, and message are required' });
    }

    if (!process.env.RESEND_API_KEY) {
      return respond(500, { error: 'Missing RESEND_API_KEY in Vercel' });
    }

    const resendResp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + process.env.RESEND_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'onboarding@resend.dev',
        to: 'vagaricompany@gmail.com',
        reply_to: email,
        subject: 'Contact Form: ' + name + (reference ? ' (' + reference + ')' : ''),
        html: `
          <h2>New Contact Message</h2>
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Order Reference:</strong> ${reference || '—'}</p>
          <p><strong>Message:</strong></p>
          <p>${message}</p>
        `
      })
    });

    if (!resendResp.ok) {
      const errText = await resendResp.text();
      return respond(500, { error: 'Email failed to send', details: errText });
    }

    return respond(200, { success: true });

  } catch (err) {
    return respond(500, { error: 'Server error', details: err && err.message ? err.message : String(err) });
  }
};
