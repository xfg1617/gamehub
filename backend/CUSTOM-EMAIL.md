# GameHub emails from your own address (Dec 2026)

Supabase's built-in sender mails from a Supabase address, says "Supabase", and only sends a few emails an hour.
These steps make the emails come from GameHub (noreply@gamehub.us.com) with GameHub's look, and the button in
them goes straight to gamehub.us.com.

## 1. A free email sender (Resend)
1. Make a free account at resend.com.
2. Domains → Add domain → `gamehub.us.com`. Resend shows a few DNS records.
3. In Cloudflare → gamehub.us.com → DNS, add each record exactly as Resend shows it (turn the orange cloud OFF for them).
4. Back in Resend press Verify (can take a few minutes).
5. API Keys → Create API key (sending access). Copy it. Don't send it to anyone, including Claude.

## 2. Tell Supabase to use it
Supabase → Authentication → Emails → SMTP Settings → Enable custom SMTP:
* Sender email: `noreply@gamehub.us.com`
* Sender name: `GameHub`
* Host: `smtp.resend.com` · Port: `465` · Username: `resend` · Password: the Resend API key
Save.

## 3. Site address
Supabase → Authentication → URL Configuration → Site URL = `https://gamehub.us.com`.

## 4. The email designs
Supabase → Authentication → Emails → Templates. For each one, paste the file's whole content into "Message body":
* Reset password → `email-templates/reset-password.html` (Subject: `Reset your GameHub password`)
* Confirm signup → `email-templates/confirm-signup.html` (Subject: `Confirm your GameHub email`)
* Change email address → `email-templates/change-email.html` (Subject: `Confirm your GameHub email`)
  (guests who make an account get this one)

The buttons link to `gamehub.us.com/?token_hash=...&type=...`; the site checks the link itself (net.js, `verifyOtp`).
