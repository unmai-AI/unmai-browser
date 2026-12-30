# unmAI Auth for browsers

**Preview** · Confirm that your unmAI workspace supports the API features you plan to use before rollout.

Serve `index.mjs` from your site. Use the [Node.js](https://github.com/unmai-AI/unmai-node) or [PHP](https://github.com/unmai-AI/unmai-php) server SDK to handle requests. Keep API keys and client secrets on the server.

## Optional embedded sign-in

Keep your account screens on your own site. The browser talks to your server at POST /auth/{action}. Your server contacts unmAI over HTTPS. This embedded API is separate from hosted OpenID Connect. Choose one adapter per site.

1. Register an application under unmAI Auth → Applications. Register an exact HTTPS callback on your site, even though only hosted login uses it. Select a widget if you need chat. Store your client ID and secret on the server. Fund SMS verification. Indian mobile numbers only.
2. Install a server adapter. Use persistent server-side sessions and Secure, HttpOnly, SameSite=Lax cookies. Configure trusted proxies precisely. Restrict requests to your own HTTPS origin. Apply rate limits and your site's bot checks before the adapter. The hosted CAPTCHA does not run in this embedded flow. Each accepted SMS is billable.
3. Copy only `index.mjs` to your site's /assets/unmai.mjs. Serve as JavaScript. On Laravel pages include a meta tag named csrf-token with the current CSRF token. Keep the default CSRF middleware.
4. Use one component per operation in your own pages. The components use ordinary HTML elements and inherit your CSS. Keep auth screens free of session recording, third-party scripts and body logging. The business server handles codes in this integration.

~~~html
<script type="module" src="/assets/unmai.mjs"></script>
<!-- Public sign-in page -->
<unmai-login></unmai-login>
<unmai-recover-account></unmai-recover-account>
<!-- Signed-in account settings -->
<unmai-change-phone></unmai-change-phone>
<unmai-backup></unmai-backup>
<unmai-logout></unmai-logout>
~~~

Listen for unmai-success on a component. After login, load a protected page. After changing the number or recovering, sign in again and create a new backup. Keep the backup screen open until the customer saves the code. Only one pending verification per session is supported. For custom UI import {auth} from the browser module. Use login(phone), changePhone(phone), recoverAccount(phone, backup), createBackup(), confirm(otp), getUser() and logout(). Supply 10-digit numbers and six-digit codes as strings. When a response includes step, prompt for an OTP and call confirm again. A change requires both the current and new codes.

## Email magic links with a six-digit fallback

The workspace owner can save one exact HTTPS confirmation URL per active key under Developers, for example https://shop.example.org/confirm-email. Use a dedicated path with no query, fragment or redirect. Keep it on the origin that started verification. Clearing the field disables link confirmation. The verification API never accepts a destination URL from a browser.

Add **magic_link** set to true to an email send. The standard code and the link share one expiry (default five minutes), five attempts and one send charge. First success consumes both. A newer email verification supersedes the previous one. On a different device use the six-digit code on the original page.

### Confirmation page

Serve the following on your registered URL with the browser module copied from `index.mjs`. Use HTTPS, no-store, a no-referrer policy and a page free of analytics and third-party scripts. Disable email link rewriting and tracking. Do not log tokens or verification request bodies.

~~~html
<script type="module" src="/assets/unmai.mjs"></script>
<unmai-magic-link button-text="Confirm"></unmai-magic-link>
~~~

The component clears the fragment and only posts after the visitor chooses Confirm. It sends JSON with magic_token to POST /auth/magic-link on your site. Return HTTP 200 with {"verified":true} only on success. Listen for unmai-success to navigate to your account page.

## Account handling

Use the issuer and subject as the account key. Recheck access on every private request. Never trust an ID sent by a browser or chat. Your app enforces its own permissions and clears any separate local login state on logout. Avoid storing unrelated login state in the SDK session. Express rotates the entire session. Access expires after one hour. On a logout network error local credentials are cleared but remote access can persist until expiry.

Creating a recovery code requires a fresh SMS and replaces the old code. Anyone with the saved code and a new verified mobile can transfer the account. Keep the code private. Without the old SIM or a saved code, self-service recovery is unavailable. No email recovery, transfer delay or security notifications are included. SMS-only login remains vulnerable to reassigned numbers. Test with a sandbox SMS provider before rollout.

A successful transfer preserves the subject and revokes existing grants, chat tickets and the backup code. CRM links follow the newly verified number. Existing contacts, histories and marketing preferences stay separate. Review the old CRM contact under your business's retention and messaging policies. No third-party records are migrated automatically.

## Tests

Run `npm install --no-save playwright`, `npx playwright install chromium` and `node tests/confirmation.cjs` from the repository root.
