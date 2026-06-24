const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: process.env.EMAIL_PORT == 465,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    const mailOptions = {
      from: process.env.EMAIL_FROM || '"Smart Clinic" <noreply@smartclinic.com>',
      to: options.email,
      subject: options.subject,
      html: options.html
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email dispatched: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error('Nodemailer Error:', error);
    return null;
  }
};

const sendNearingTurnNotification = async (patientEmail, patientName, tokenNumber, estimatedWaitTime) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
      <h2 style="color: #0284c7; text-align: center;">Your Turn is Nearing!</h2>
      <p>Hello <strong>${patientName}</strong>,</p>
      <p>Only 2 patients are currently ahead of you in the queue. Please arrive at the clinic.</p>
      <div style="background-color: #f0f9ff; padding: 15px; border-radius: 8px; margin: 20px 0; border: 1px solid #bae6fd;">
        <p style="margin: 5px 0;"><strong>Token Number:</strong> <span style="font-size: 18px; color: #0369a1;">#${tokenNumber}</span></p>
        <p style="margin: 5px 0;"><strong>Estimated Wait Time:</strong> <span style="font-size: 18px; color: #0369a1;">${estimatedWaitTime} minutes</span></p>
      </div>
      <p style="color: #ef4444; font-weight: bold; text-align: center;">Your appointment is approaching. Please arrive at the clinic.</p>
      <hr style="border: 0; border-top: 1px solid #eee; margin: 25px 0;" />
      <p style="font-size: 12px; color: #666; text-align: center;">Smart Clinic Queue Management System</p>
    </div>
  `;

  return sendEmail({
    email: patientEmail,
    subject: `Queue Alert: Token #${tokenNumber} - Your appointment is approaching`,
    html
  });
};

const sendEmergencyDelayNotification = async (patientEmail, patientName, tokenNumber, newWaitTime) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
      <h2 style="color: #dc2626; text-align: center;">Queue Delay Notice (Emergency Consultation)</h2>
      <p>Hello <strong>${patientName}</strong>,</p>
      <p>An emergency patient has been registered and placed immediately into the queue. This has affected the scheduling.</p>
      <div style="background-color: #fef2f2; padding: 15px; border-radius: 8px; margin: 20px 0; border: 1px solid #fecaca;">
        <p style="margin: 5px 0; color: #b91c1c;"><strong>Status:</strong> Queue delayed due to emergency consultation.</p>
        <p style="margin: 5px 0;"><strong>Your Token:</strong> #${tokenNumber}</p>
        <p style="margin: 5px 0;"><strong>New Estimated Wait Time:</strong> ${newWaitTime} minutes</p>
      </div>
      <p>We apologize for this delay and appreciate your cooperation in prioritizing emergency care.</p>
      <hr style="border: 0; border-top: 1px solid #eee; margin: 25px 0;" />
      <p style="font-size: 12px; color: #666; text-align: center;">Smart Clinic Queue Management System</p>
    </div>
  `;

  return sendEmail({
    email: patientEmail,
    subject: `Queue Delay Alert: Emergency Insertion (Token #${tokenNumber})`,
    html
  });
};

module.exports = {
  sendEmail,
  sendNearingTurnNotification,
  sendEmergencyDelayNotification
};
