# unmAI Auth for browsers

**Preview** · Confirm that your unmAI workspace supports the API features you plan to use before rollout.

Serve `index.mjs` from your site. Use the [Node.js](https://github.com/unmai-AI/unmai-node) or [PHP](https://github.com/unmai-AI/unmai-php) server SDK to handle requests. Keep API keys and client secrets on the server.

## Choose your sign-in interface

Use one of these three modes with the same server adapter. Load the browser module on your own HTTPS origin. Never include an API key, Auth secret or session token in the browser module.

### Default components

~~~html
<script type="module" src="/assets/unmai.mjs"></script>
<unmai-login></unmai-login>
~~~

The card follows the device theme. Set `theme="light"` or `theme="dark"` on any component to override it. The six visual code cells use one native field for paste, keyboard input and SMS autofill. A 30-second resend countdown is available for sign-in, backup creation and the current-number check. A resend can incur another SMS charge. Start again for recovery or a second phone check. The UI does not retain a recovery secret to replay it.

### Branded components

~~~html
<style>
  unmai-login {
    --unmai-accent: #185548;
    --unmai-on-accent: white;
    --unmai-heading: normal 34px/1.1 Georgia, serif;
    --unmai-control-radius: 8px;
    --unmai-radius: 16px;
  }
  unmai-login::part(title) { letter-spacing: -.02em; }
</style>
<unmai-login brand="Northwind" theme="light" button-text="Text me a code">
  <img slot="logo" src="/brand.svg" height="48" alt="">
  <a slot="after" href="/recover">Lost your phone?</a>
  <a slot="footer" href="/privacy">Privacy policy</a>
</unmai-login>
<script type="module">
  const view = document.querySelector('unmai-login');
  view.messages = {
    login: 'Welcome back',
    loginHint: 'Sign in to manage your orders and returns.',
    verify: 'Continue',
    codeError: 'Check the code and try again.'
  };
  view.addEventListener('unmai-success', () => location.assign('/account'));
  await import('/assets/unmai.mjs');
</script>
~~~

Set `messages` before the component connects or before its first module import. The module exports the full `messages` dictionary for translations, including errors by HTTP status. Preserve placeholders such as `{number}`, `{seconds}` and `{host}`. Retain accurate signup, consent and disclosure text. Use trusted first-party images and links. Supply a style nonce on the component if required by your content security policy.

- **Colors** — `--unmai-accent`, `--unmai-on-accent`, `--unmai-text`, `--unmai-muted`, `--unmai-surface`, `--unmai-link`, `--unmai-border`, `--unmai-error`.
- **Layout** — `--unmai-width`, `--unmai-padding`, `--unmai-radius`, `--unmai-control-radius`, `--unmai-shadow`.
- **Type** — `--unmai-font` is a family list. `--unmai-heading` is the full CSS font shorthand.
- **CSS parts** — `card`, `header`, `icon`, `brand`, `title`, `description`, `form`, `fields`, `label`, `field`, `prefix`, `input`, `phone`, `newPhone`, `backup`, `otp`, `digits`, `digit`, `submit`, `actions`, `secondary`, `note`, `error`, `recovery-code`, `footer`, `attribution`.

Version 0.2 uses Shadow DOM. Migrate old page selectors to CSS parts. Use `unstyled` to skip the internal stylesheet and render a plain OTP input, or use headless mode for your own markup. Keep controls readable in both themes.

The built-in footer links **Secured by unm.ai** to the unmAI home page in a new tab. Content in the footer slot appears above the link.

### Headless API

Headless mode renders no markup. Include this link at the bottom of your own authentication pages.

~~~html
<a href="https://unm.ai/" target="_blank" rel="noopener noreferrer">Secured by unm.ai</a>
~~~

Import the module with `?headless` to skip custom element registration. Connect your own inputs, messages, loading states and navigation to these functions. The example takes a ten-digit Indian number and a six-digit code as strings.

~~~js
import {auth} from '/assets/unmai.mjs?headless';

export async function requestCode(phone) {
  const pending = await auth.login(phone);
  if (pending.step !== 'login') throw new Error('Unable to start sign-in');
}

export async function submitCode(code) {
  const result = await auth.confirm(code);
  if (!result.subject) throw new Error('Sign-in failed');
  location.assign('/account');
}
~~~

Handle rejected requests in your UI. HTTP failures expose `error.status`. Keep one pending operation per session. The server must check authorization on the destination page. For a phone change, call `auth.changePhone(newNumber)`, confirm the current code, then confirm the new code when the returned step is `new`. Recovery uses `auth.recoverAccount(newNumber, savedCode)`. Use `auth.createBackup()` and confirm the SMS to display a fresh recovery code once. Never log it or store it in browser storage.

For headless email confirmation, call `const confirmEmail = auth.emailConfirmation()` as soon as the dedicated callback page loads. This removes the token fragment and returns a single-use function or `null`. Call `await confirmEmail()` only after the visitor explicitly confirms. Offer the original code flow when the link is unavailable. Never redeem on page load.

## Optional embedded sign-in

Keep your account screens on your own site. The browser talks to your server at POST /auth/{action}. Your server contacts unmAI over HTTPS. This embedded API is separate from hosted OpenID Connect. Choose one adapter per site.

1. Register an application under unmAI Auth → Applications. Register an exact HTTPS callback on your site, even though only hosted login uses it. Select a widget if you need chat. Store your client ID and secret on the server. Fund SMS verification. Indian mobile numbers only.
2. Install a server adapter. Use persistent server-side sessions and Secure, HttpOnly, SameSite=Lax cookies. Configure trusted proxies precisely. Restrict requests to your own HTTPS origin. Apply rate limits and your site's bot checks before the adapter. The hosted CAPTCHA does not run in this embedded flow. Each accepted SMS is billable.
3. Copy only `index.mjs` to your site's /assets/unmai.mjs. Serve as JavaScript. On Laravel pages include a meta tag named csrf-token with the current CSRF token. Keep the default CSRF middleware.
4. Use one component per operation in your own pages. The browser components use Shadow DOM. Customize them with CSS variables, slots and parts, or [use the headless API](#headless-api). Keep auth screens free of session recording, third-party scripts and body logging. The business server handles codes in this integration.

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

Creating a recovery code requires a fresh SMS and replaces the old code. Anyone with the saved code and a new verified mobile can transfer the account. Keep the code private. Without the old SIM or a saved code, self-service recovery is unavailable. No email recovery, transfer delay or security notifications are included. SMS-only login remains vulnerable to reassigned numbers. Test the flow in a sandbox before rollout.

A successful transfer preserves the subject and revokes existing grants, chat tickets and the backup code. CRM links follow the newly verified number. Existing contacts, histories and marketing preferences stay separate. Review the old CRM contact under your business's retention and messaging policies. No third-party records are migrated automatically.

## Tests

Run `npm install --no-save playwright`, `npx playwright install chromium`, `node tests/confirmation.cjs` and `node tests/forms.cjs` from the repository root.
