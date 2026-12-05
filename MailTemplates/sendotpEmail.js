const sendotpEmail = (otp, username = "User") => `

<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>

<body style="margin:0; padding:20px; background-color:#D2CF9A; font-family:Arial, Helvetica, sans-serif;">

  <table width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
      <td align="center">

        <table width="100%" cellpadding="0" cellspacing="0" border="0"
          style="max-width:480px; background-color:#ffffff; border-radius:10px; overflow:hidden;">

          <!-- Header -->
          <tr>
            <td align="center" style="background-color:#28301C; padding:20px;">
              <h2 style="margin:0; color:#D2CF9A; font-size:24px;">
              Certi Chain
              </h2>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:30px; color:#28301C;">

              <h3 style="margin:0 0 15px; color:#9A7E3B;">
                Hello ${username}!
              </h3>

              <p style="font-size:14px; line-height:1.6; margin:0 0 20px;">
                Here is your one-time password (OTP) for your Certi Chain account.
              </p>

              <!-- OTP -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center"
                    style="background-color:#D2CF9A; border:1px dashed #9A7E3B; border-radius:8px; padding:18px;">

                    <h1 style="margin:0; color:#28301C; font-size:32px; letter-spacing:8px;">
                      ${otp}
                    </h1>

                  </td>
                </tr>
              </table>

              <p style="font-size:13px; line-height:1.6; color:#666666; margin:20px 0 0;">
                This code is valid for <strong>10 minutes</strong>.
                Do not share it with anyone.
              </p>

              <p style="font-size:14px; margin:22px 0 0; color:#28301C;">
                Regards,<br />
                <strong style="color:#9A7E3B;">Team Certi Chain</strong>
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background-color:#D2CF9A; padding:14px;">
              <p style="margin:0; color:#28301C; font-size:11px;">
                © 2026 Certi Chain. All rights reserved.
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

export default sendotpEmail;
