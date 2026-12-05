import nodemailer from "nodemailer";
import config from "./config.js";

const transportOptions = config.SMTP_SERVICE
  ? {
      service: config.SMTP_SERVICE,
      auth: {
        user: config.SMTP_USER || config.SENDER_EMAIL,
        pass: config.SMTP_PASSWORD,
      },
    }
  : {
      host: config.SMTP_HOST || "smtp-relay.brevo.com",
      port: Number(config.SMTP_PORT) || 587,
      secure: Number(config.SMTP_PORT) === 465,
      auth: {
        user: config.SMTP_USER,
        pass: config.SMTP_PASSWORD,
      },
    };

const transporter = nodemailer.createTransport(transportOptions);

try {
  await transporter.verify();
  console.log("Server is ready to take our messages");
} catch (err) {
  console.error("Verification failed:", err);
}

const sendEmail = async (to, subject, html) => {
  try {
    const info = await transporter.sendMail({
      from: `Certi Chain <${config.SENDER_EMAIL}>`, // Sender address
      to, // Receiver email address
      subject, // Subject line
      html,
    });

    console.log("Message sent: %s", info.messageId);
    const previewUrl = nodemailer.getTestMessageUrl(info);
    console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error("Error sending email:", error.message);
  }
};

export default sendEmail;
