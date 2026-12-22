module.exports = async function handler(req, res) {
  function respond(status, obj) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.end(JSON.stringify(obj));
  }

  try {
    const clientId = process.env.STITCH_CLIENT_ID;
    const clientSecret = process.env.STITCH_CLIENT_SECRET;
    const resendKey = process.env.RESEND_API_KEY;

    const result = {
      stitch: null,
      email: null
    };

    // 1. Test Stitch token
    if (!clientId || !clientSecret) {
      result.stitch = {
        success: false,
        error: 'Missing STITCH_CLIENT_ID or STITCH_CLIENT_SECRET',
        hasClientId: !!clientId,
        hasClientSecret: !!clientSecret
      };
    } else {
      const tokenResp = await fetch('https://express.stitch.money/api/v1/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: clientId,
          clientSecret: clientSecret,
          scope: 'client_paymentrequest'
        })
      });

      const tokenText = await tokenResp.text();
      let tokenData;
      try { tokenData = JSON.parse(tokenText); } catch { tokenData = tokenText; }

      result.stitch = {
        success: tokenResp.ok && tokenData && tokenData.success === true,
        httpStatus: tokenResp.status,
        response: tokenData
      };
    }

    // 2. Test Resend email
    if (!resendKey) {
      result.email = {
        success: false,
        error: 'Missing RESEND_API_KEY in Vercel environment variables'
      };
    } else {
      const emailResp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + resendKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: 'onboarding@resend.dev',
          to: 'vagaricompany@gmail.com',
          subject: 'Test Email from Vagari LED Store',
          html: '<p>Resend is working. Your LED store order notifications will arrive here.</p>'
        })
      });

      const emailText = await emailResp.text();
      let emailData;
      try { emailData = JSON.parse(emailText); } catch { emailData = emailText; }

      result.email = {
        success: emailResp.ok,
        httpStatus: emailResp.status,
        response: emailData
      };
    }

    return respond(200, {
      success: result.stitch.success && result.email.success,
      ...result
    });

  } catch (error) {
    return respond(200, {
      success: false,
      caughtError: error && error.message ? error.message : String(error)
    });
  }
};
