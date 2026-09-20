def get_otp_email_template(otp: str) -> tuple[str, str]:
    subject = "Your Hevika Funds Verification Code"
    text_body = f"Your verification code is {otp}. It expires in 10 minutes."
    html_body = f"""
    <div style="font-family: sans-serif; max-width: 600px; margin: auto;">
        <h2>Verify your email</h2>
        <p>Your verification code is:</p>
        <h1 style="color: #4A90E2; letter-spacing: 2px;">{otp}</h1>
        <p>This code will expire in 10 minutes.</p>
    </div>
    """
    return subject, html_body, text_body

def get_notification_email_template(title: str, message: str) -> tuple[str, str]:
    subject = f"Notification: {title}"
    text_body = message
    html_body = f"""
    <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eaeaea;">
        <h2 style="color: #333;">{title}</h2>
        <p style="color: #555; line-height: 1.5;">{message}</p>
        <hr style="border: 0; border-top: 1px solid #eaeaea; margin: 20px 0;" />
        <p style="color: #999; font-size: 12px;">This is an automated notification from Hevika Funds.</p>
    </div>
    """
    return subject, html_body, text_body
