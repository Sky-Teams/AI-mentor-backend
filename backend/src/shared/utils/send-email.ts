import nodemailer from "nodemailer";
import SMTPTransport from "nodemailer/lib/smtp-transport";
import crypto from "crypto";

const emailTemplate = (fullName: string, verifyUrl: string) => {
  const brandName = process.env.BRAND_NAME;
  const currentYear = new Date().getFullYear();
  const html = `
<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>

  <body style="margin: 0; padding: 0; background-color: #fff7ed; font-family: Arial, Helvetica, sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding: 40px 0">
      <tr>
        <td align="center">
          <table
            class="container"
            width="100%"
            cellpadding="0"
            cellspacing="0"
            style="
              max-width: 600px;
              background: #ffffff;
              border-radius: 12px;
              box-shadow: 0 5px 20px rgba(0, 0, 0, 0.05);
            "
          >
            <tr>
              <td class="content" style="padding: 40px">
                <h2
                  style="
                    margin: 0;
                    color: #f97316;
                    font-size: 24px;
                    text-align: center;
                  "
                >
                  ${brandName}
                </h2>

                <hr
                  style="
                    border: none;
                    border-top: 1px solid #bbb;
                    margin: 20px 0;
                  "
                />

                <div style="color: #1f2937; font-size: 14px; line-height: 1.7">
                  <p>Hi ${fullName},</p>

                  <p>Verify your email address to confirm your account. You can sign in now without verification.</p>

                  <div style="text-align: center; margin: 35px 0">
                    <a
                      href="${verifyUrl}"
                      class="btn"
                      style="
                        background-color: #16cbf9;
                        color: #ffffff;
                        text-decoration: none;
                        padding: 15px 30px;
                        border-radius: 8px;
                        font-weight: bold;
                        font-size: 16px;
                        display: inline-block;
                      "
                    >
                      Verify My Email
                    </a>
                  </div>

                  <p>This link will expire in <strong>15 minutes</strong>.</p>

                  <p>If you didn’t create an account, you can ignore this email.</p>

                  <p style="margin-top: 30px">
                    Thanks,<br />
                    ${brandName} Team
                  </p>
                </div>
              </td>
            </tr>
          </table>

          <!-- Footer -->
          <table
            class="footer"
            width="100%"
            cellpadding="0"
            cellspacing="0"
            style="
              max-width: 600px;
              background-color: #1f2937;
              border-radius: 0 0 12px 12px;
            "
          >
            <tr>
              <td
                style="
                  text-align: center;
                  font-size: 12px;
                  color: #9ca3af;
                  padding: 20px;
                "
              >
                © ${currentYear} ${brandName}. All rights reserved.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;
  return html;
};

const resetPasswordTemplate = (fullName: string, resetUrl: string) => {
  const brandName = process.env.BRAND_NAME;
  const currentYear = new Date().getFullYear();
  const html = `
<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      @media only screen and (max-width: 600px) {
        .container {
          width: 100% !important;
          padding: 20px !important;
        }
        .content {
          padding: 20px !important;
        }
        .btn {
          width: 100% !important;
          padding: 15px 0 !important;
        }
        .footer {
          width: 100% !important;
        }
      }
    </style>
  </head>

  <body style="margin: 0; padding: 0; background-color: #fff7ed; font-family: Arial, Helvetica, sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding: 40px 0">
      <tr>
        <td align="center">
          <table
            class="container"
            width="100%"
            cellpadding="0"
            cellspacing="0"
            style="
              max-width: 600px;
              background: #ffffff;
              border-radius: 12px;
              box-shadow: 0 5px 20px rgba(0, 0, 0, 0.05);
            "
          >
            <tr>
              <td class="content" style="padding: 40px">
                <h2
                  style="
                    margin: 0;
                    color: #f97316;
                    font-size: 24px;
                    text-align: center;
                  "
                >
                  ${brandName}
                </h2>

                <hr
                  style="
                    border: none;
                    border-top: 1px solid #bbb;
                    margin: 20px 0;
                  "
                />

                <div style="color: #1f2937; font-size: 14px; line-height: 1.7">
                  <p>Hi ${fullName},</p>

                  <p>
                    We received a request to reset your password for your
                    account.
                  </p>

                  <p>Please click the button below to set a new one:</p>

                  <div style="text-align: center; margin: 35px 0">
                    <a
                      href="${resetUrl}"
                      class="btn"
                      style="
                        background-color: #16cbf9;
                        color: #ffffff;
                        text-decoration: none;
                        padding: 15px 30px;
                        border-radius: 8px;
                        font-weight: bold;
                        font-size: 16px;
                        display: inline-block;
                      "
                    >
                      Reset My Password
                    </a>
                  </div>

                  <p>This link will expire in <strong>15 minutes</strong>.</p>

                  <p>
                    If you did not request a password reset, please ignore this
                    email. Your account remains secure.
                  </p>

                  <p style="margin-top: 30px">
                    Thanks,<br />
                    ${brandName} Team
                  </p>
                </div>
              </td>
            </tr>
          </table>

          <!-- Footer -->
          <table
            class="footer"
            width="100%"
            cellpadding="0"
            cellspacing="0"
            style="
              max-width: 600px;
              background-color: #1f2937;
              border-radius: 0 0 12px 12px;
            "
          >
            <tr>
              <td
                style="
                  text-align: center;
                  font-size: 12px;
                  color: #9ca3af;
                  padding: 20px;
                "
              >
                © ${currentYear} ${brandName}. All rights reserved.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;
  return html;
};

export const sendEmail = async (
  to: string,
  fullName: string,
  subject: string,
  url: string,
) => {
  const mailConfig: SMTPTransport.Options = {
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT ? parseInt(process.env.EMAIL_PORT) : 587,
    secure: process.env.EMAIL_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  };

  const transporter = nodemailer.createTransport(mailConfig);

  const html =
    subject === "Verify your email"
      ? emailTemplate(fullName, url)
      : resetPasswordTemplate(fullName, url);

  const emailOptions = {
    to,
    from: process.env.EMAIL_FROM,
    subject,
    html,
  };

  await transporter.sendMail(emailOptions);
};

// export const sendEmail = async (
//   to: string,
//   fullName: string,
//   subject: string,
//   url: string,
// ) => {
//   const html =
//     subject === "Verify your email"
//       ? emailTemplate(fullName, url)
//       : resetPasswordTemplate(fullName, url);

//   const brevoURL = process.env.BREVO_URL || "";
//   const apiKey = process.env.BREVO_API_KEY || "";

//   const emailData = {
//     sender: {
//       name: process.env.BRAND_NAME,
//       email: process.env.EMAIL_FROM,
//     },
//     to: [{ email: to }],
//     subject: subject,
//     htmlContent: html,
//   };

//   try {
//     const response = await fetch(brevoURL, {
//       method: "POST",
//       headers: {
//         accept: "application/json",
//         "content-type": "application/json",
//         "api-key": apiKey,
//       },
//       body: JSON.stringify(emailData),
//     });

//     if (response.status !== 201) {
//       const error = await response.json();
//       console.log("Failed to send email", error);
//     }
//   } catch (error) {
//     console.error("Failed to send email", error);
//   }
// };

export const hashToken = (token: string) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};
