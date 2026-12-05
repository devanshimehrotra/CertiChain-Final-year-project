const verificationEmail = (otp, username = "User") => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ProManager Account Verification</title>
</head>

<body style="margin:0; padding:0; background-color:#D2CF9A; font-family:Arial, Helvetica, sans-serif;">

  <table width="100%" cellpadding="0" cellspacing="0" border="0"
    style="background-color:#D2CF9A; padding:30px 15px;">
    <tr>
      <td align="center">

        <table width="100%" cellpadding="0" cellspacing="0" border="0"
          style="max-width:550px; background-color:#ffffff; border-radius:12px; overflow:hidden;">

          <!-- Header -->
          <tr>
            <td align="center"
              style="background-color:#28301C; padding:28px 20px;">

              <h1 style="margin:0; color:#D2CF9A; font-size:28px;">
               CertiChain
              </h1>

              <p style="margin:8px 0 0; color:#D2CF9A; font-size:13px;">
               Verify with Trust. Certify with Confidence.
              </p>

            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:35px 30px; color:#28301C;">

              <h2 style="margin:0 0 18px; color:#9A7E3B; font-size:22px;">
                Welcome to CertiChain!
              </h2>

              <p style="font-size:15px; line-height:1.7; margin:0 0 15px;">
                Hi <strong style="color:#9A7E3B;">${username}</strong>,
              </p>

              <p style="font-size:15px; line-height:1.7; margin:0 0 22px;">
                Thank you for creating your CertiChain account.
                We're excited to have you on board!
                To complete your registration, please verify
                your email address using the verification code below.
              </p>

              <!-- Verification Code -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center"
                    style="background-color:#D2CF9A; border:1px dashed #9A7E3B; border-radius:10px; padding:22px;">

                    <p style="margin:0 0 10px; color:#9A7E3B; font-size:13px; font-weight:bold;">
                      YOUR VERIFICATION CODE
                    </p>

                    <h1 style="margin:0; color:#28301C; font-size:34px; letter-spacing:10px;">
                      ${otp}
                    </h1>

                  </td>
                </tr>
              </table>

              <p style="font-size:14px; line-height:1.6; margin:22px 0 0; color:#555555;">
                This verification code is valid for
                <strong>10 minutes</strong>. Please do not share
                this code with anyone.
              </p>

              <p style="font-size:14px; line-height:1.6; margin:18px 0 0; color:#555555;">
                If you did not create a CertiChain account,
                you can safely ignore this email.
              </p>

              <p style="font-size:15px; margin:28px 0 0; color:#28301C;">
                Best regards,<br />
                <strong style="color:#9A7E3B;">Team CertiChain</strong>
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center"
              style="background-color:#D2CF9A; padding:18px 20px;">

              <p style="margin:0; color:#28301C; font-size:12px;">
                © 2026 CertiChain. All rights reserved.
              </p>

              <p style="margin:7px 0 0; color:#777777; font-size:11px;">
                This is an automated email. Please do not reply.
              </p>

            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>
`;

export default verificationEmail;
