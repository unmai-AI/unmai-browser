async function post(action, fields={}) {
  const response = await fetch('/auth/'+action, {
    method:'POST', credentials:'same-origin', mode:'same-origin', cache:'no-store', redirect:'error',
    headers:{...(document.querySelector('meta[name=csrf-token]') ? {'X-CSRF-TOKEN':document.querySelector('meta[name=csrf-token]').content} : {}),'Content-Type':'application/json',Accept:'application/json'}, body:JSON.stringify(fields)
  });
  if (!response.ok) {
    const messages = {
      400:'This request expired. Start again.',
      401:'Check your recovery code or sign in again.',
      409:'This number or session is already in use.',
      422:'Check your number or code and try again.',
      429:'Too many requests. Please wait before trying again.'
    };
    throw Object.assign(new Error(messages[response.status] || 'Unable to complete this request. Please try again.'), {status:response.status});
  }
  return response.json();
}

export const auth = {
  login: phone => post('login',{phone}),
  changePhone: phone => post('change',{phone}),
  createBackup: () => post('backup'),
  recoverAccount: (phone,backup) => post('recover',{phone,backup}),
  confirm: otp => post('confirm',{otp}),
  getUser: () => post('me'),
  logout: () => post('logout'),

  // Call on the dedicated confirmation page. Redeem only on explicit confirmation.
  emailConfirmation() {
    const match = /^#unmai=([a-f0-9]{64})$/.exec(location.hash);
    if (location.hash.startsWith('#unmai=')) history.replaceState(null, '', location.pathname);
    if (!match || location.protocol !== 'https:') return null;
    return async () => {
      if (!match[1]) throw new Error('Confirmation already attempted.');
      const request = post('magic-link', {magic_token:match[1]});
      match[1] = '';
      const result = await request;
      if (result?.verified !== true) throw new Error('Unable to confirm this email.');
      return result;
    };
  }
};

export const messages = Object.freeze({
  login: 'Sign in or sign up', loginHint: 'Enter your mobile number to continue. We’ll send you a six-digit code by SMS.',
  loginNote: 'If you’re new, verifying your number creates an account and adds you to this business’s contacts.',
  changePhone: 'Change mobile number', changePhoneHint: 'Enter your new number. We’ll verify your current number first, then the new one.',
  recoverAccount: 'Recover your account', recoverAccountHint: 'Use your saved recovery code and a new mobile number to regain access.',
  createBackup: 'Create a recovery code', createBackupHint: 'Verify your mobile number to get a one-time code for account recovery. This replaces your previous code.',
  logout: 'Sign out?', logoutHint: 'You’ll need a new verification code to sign in again.',
  magicLink: 'Confirm your email', magicLinkHint: 'Confirm your email for {host} only if you requested this link.',
  invalidLink: 'Open the link from your email or enter the code in your original browser.',
  linkError: 'Unable to confirm. Try the code in your original browser or request a new email.',
  phone: 'Mobile number', newPhone: 'New mobile number', placeholder: '10-digit number',
  backup: 'Saved recovery code', backupPlaceholder: '32-character code',
  send: 'Send verification code', confirm: 'Confirm', signOut: 'Sign out', verify: 'Verify code',
  otp: 'Verification code', check: 'Check your phone', current: 'Verify your current number', next: 'Verify your new number',
  sent: 'Enter the six-digit code sent to {number}. It expires in five minutes.',
  currentNumber: 'your current number', first: 'Step 1 of 2', second: 'Step 2 of 2',
  resend: 'Resend code', wait: 'Resend in {seconds}s', reset: 'Start again', busy: 'Please wait…',
  signedIn: 'Signed in.', signedOut: 'Signed out.', verified: 'Email verified.',
  updated: 'Number updated', updatedHint: 'Sign in with your new number and create a new recovery code.',
  save: 'Save your recovery code', saveHint: 'Keep this code in a private place. You won’t see it again.',
  hide: 'Hide code', hidden: 'Recovery code hidden.',
  invalidPhone: 'Enter a 10-digit Indian mobile number starting with 6, 7, 8 or 9.',
  invalidBackup: 'Enter your 32-character recovery code.', invalidOtp: 'Enter all six digits.',
  codeError: 'That code is invalid or expired. Check the digits or start again.',
  failed: 'Unable to complete this request. Please try again.',
  400: 'This request expired. Start again.', 401: 'Check your recovery code or sign in again.',
  403: 'Access denied. Please restart from your website.', 409: 'This number or session is already in use.',
  422: 'Check your number or code and try again.', 429: 'Too many requests. Please wait before trying again.'
});

const styles = `
:host{display:block;width:100%;max-width:var(--unmai-width,428px);margin-inline:auto;color-scheme:light;
 --bg:#fff;--ink:#142039;--muted:#56647b;--line:#dce2ec;--soft:#f4f7fc;--link:#304fd5;--error:#ae2744}
:host([theme=dark]){color-scheme:dark;--bg:#141c2e;--ink:#f5f7ff;--muted:#b8c3db;--line:#39455e;--soft:#202b42;--link:#acbeff;--error:#ff9cac}
@media(prefers-color-scheme:dark){
 :host(:not([theme=light])){color-scheme:dark;--bg:#141c2e;--ink:#f5f7ff;--muted:#b8c3db;--line:#39455e;--soft:#202b42;--link:#acbeff;--error:#ff9cac}
}
*{box-sizing:border-box}
[hidden]{display:none!important}
article{--accent:var(--unmai-accent,#3457e9);--surface:var(--unmai-surface,var(--bg));--text:var(--unmai-text,var(--ink));--sub:var(--unmai-muted,var(--muted));--border:var(--unmai-border,var(--line));
 position:relative;isolation:isolate;overflow:hidden;font:400 15px/1.55 var(--unmai-font,system-ui,sans-serif);color:var(--text);text-align:center;overflow-wrap:anywhere;
 background:var(--surface);border:1px solid var(--border);border-radius:var(--unmai-radius,26px);
 padding:var(--unmai-padding,clamp(20px,6vw,36px));box-shadow:var(--unmai-shadow,0 18px 54px -22px #19295338,0 3px 8px #19295306)}
article:before{content:"";position:absolute;inset:0 0 auto;height:152px;z-index:-1;background:radial-gradient(circle,color-mix(in srgb,var(--accent) 19%,transparent) 1px,transparent 1.3px) center top/14px 14px,linear-gradient(color-mix(in srgb,var(--accent) 8%,transparent),transparent);mask-image:linear-gradient(black,transparent)}
header{display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;font-size:14px;font-weight:650}
.mark{width:54px;height:54px;display:grid;place-items:center;background:var(--accent);color:var(--unmai-on-accent,white);border-radius:17px;box-shadow:0 6px 16px color-mix(in srgb,var(--accent) 23%,transparent),inset 0 1px 2px #ffffff60;outline:5px solid var(--surface)}
img{max-width:100%;max-height:60px;object-fit:contain}
svg{display:block;width:26px;height:26px}
h2{font:var(--unmai-heading,650 clamp(25px,5vw,30px)/1.18 system-ui,sans-serif);letter-spacing:-.04em;margin:22px 0 0}
p{font-size:14px;line-height:1.6;margin:10px auto 0;color:var(--sub)}
form{margin-top:25px}
label{display:block;font-size:13px;font-weight:600;text-align:start;margin:16px 0 7px}
.field{display:flex;align-items:center;border:1px solid var(--border);border-radius:var(--unmai-control-radius,12px);min-height:52px;box-shadow:0 2px 3px #18255105}
.prefix{flex:none;white-space:nowrap;direction:ltr;font-size:15px;font-weight:600;padding:0 14px;border-inline-end:1px solid var(--border)}
input{font:inherit;font-size:16px;min-width:0;width:100%;background:none;color:inherit;border:none;padding:13px;outline:none}
input::placeholder{color:var(--sub);opacity:.85}
.field:focus-within,.digits:focus-within,button:focus-visible{outline:3px solid color-mix(in srgb,var(--accent) 25%,transparent);outline-offset:2px;border-color:var(--accent)}
.digits{position:relative;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:clamp(4px,1vw,8px);border-radius:10px;direction:ltr}
.digits span{display:grid;place-items:center;min-height:52px;font-size:23px;font-weight:600;background:var(--soft);border:1px solid var(--border);border-radius:10px}
.digits:focus-within .active{border:2px solid var(--accent);background:var(--surface)}
.digits input{position:absolute;inset:0;height:100%;opacity:0;cursor:text}
button{cursor:pointer;font:inherit;font-weight:600;min-height:44px;border:0;color:var(--unmai-link,var(--link));background:none;padding:8px 10px;border-radius:var(--unmai-control-radius,12px);font-size:13px}
button.primary{display:flex;align-items:center;justify-content:center;gap:10px;background:var(--accent);color:var(--unmai-on-accent,white);width:100%;min-height:52px;padding:13px 16px;font-size:15px;box-shadow:0 4px 10px color-mix(in srgb,var(--accent) 16%,transparent);margin-top:20px}
.primary svg{width:18px;height:18px}
button:hover:not(:disabled){filter:brightness(.93)}
button:disabled{cursor:default;opacity:.7}
.actions{display:flex;align-items:center;justify-content:space-between;gap:4px;margin-top:6px;flex-wrap:wrap}
[role=alert]{color:var(--unmai-error,var(--error));text-align:start;font-size:13px}
:empty:is(p,footer,.actions){display:none}
small{display:block;font-size:12px;line-height:1.6;color:var(--sub);margin-top:16px}
footer{display:grid;justify-items:center;gap:8px;color:var(--sub);font-size:12px;margin-top:22px;border-top:1px solid var(--border);padding-top:18px}
footer slot{display:contents}
footer a{display:inline-flex;align-items:center;gap:5px;color:inherit;text-decoration:none;min-height:26px}
footer a:hover,footer a:focus-visible{text-decoration:underline;text-underline-offset:3px}
footer svg{width:14px;height:14px}
code{display:block;padding:16px;margin:20px 0 8px;font:600 16px/1.6 monospace;border-radius:12px;background:var(--soft);user-select:all;overflow-wrap:anywhere}
@media(forced-colors:active){button{border:1px solid ButtonText}.digits:focus-within .active{border-color:Highlight}}
`;

const paths = {
  login:'M8 10V7a4 4 0 0 1 8 0v3 M6 10h12q2 0 2 2v8q0 2-2 2H6q-2 0-2-2v-8q0-2 2-2 M12 15v2',
  magicLink:'M2 5h20v14H2z M2 6l10 7L22 6',
  changePhone:'M7 2h10q1 0 1 1v18q0 1-1 1H7q-1 0-1-1V3q0-1 1-1 M11 18h2',
  recoverAccount:'M15 14a6 6 0 1 0-5-5l-8 8v5h5v-3h3v-3z M17 7h.1',
  createBackup:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6z M8 12l3 3 5-6',
  logout:'M10 3H4v18h6 M10 12h12m-5-5 5 5-5 5',
  success:'M4 12l5 5L20 6', arrow:'M4 12h16m-6-6 6 6-6 6'
};
function icon(type) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  for (const [key,value] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})) svg.setAttribute(key,value);
  const path = document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('width','24');
  svg.setAttribute('height','24');
  path.setAttribute('d',paths[type]);
  svg.append(path);
  return svg;
}
function node(tag,part,text) {
  const el = document.createElement(tag);
  if (part) el.setAttribute('part',part);
  if (text) el.textContent = text;
  return el;
}
const components = {
  login:'login', 'change-phone':'changePhone', backup:'createBackup',
  'recover-account':'recoverAccount', logout:'logout', 'magic-link':'magicLink'
};

// The headless entry point has no DOM registration or rendering side effects.
if (typeof customElements !== 'undefined' && !new URL(import.meta.url).searchParams.has('headless')) {
  for (const [tag,method] of Object.entries(components)) {
    if (customElements.get('unmai-'+tag)) continue;
    customElements.define('unmai-'+tag,class extends HTMLElement {
      connectedCallback() {
        if (!this.shadowRoot) mount(this,method);
        this.refreshTimer?.();
      }
      disconnectedCallback() { clearInterval(this.timer); }
    });
  }
}

function mount(host,method) {
  const root = host.attachShadow({mode:'open'});
  const t = (key,vars={}) => String(host.messages?.[key] ?? messages[key] ?? '')
    .replace(/\{(\w+)\}/g, (_,name) => vars[name] ?? '');
  const style = node('style',null,styles);
  if (host.nonce) style.nonce = host.nonce;
  if (!host.hasAttribute('unstyled')) root.append(style);
  const card = node('article','card');
  const header = node('header','header');
  const logo = node('slot');
  logo.name = 'logo';
  const mark = node('div','icon');
  mark.className = 'mark';
  mark.append(icon(method));
  logo.append(mark);
  header.append(logo);
  const brand = host.getAttribute('brand');
  if (brand) header.append(node('span','brand',brand));
  const title = node('h2','title');
  title.tabIndex = -1;
  const intro = node('p','description');
  const form = node('form','form');
  form.noValidate = true;
  const fields = node('div','fields');
  const error = node('p','error');
  error.id = 'error';
  error.setAttribute('role','alert');
  const submit = node('button','submit');
  submit.className = 'primary';
  const actions = node('div','actions');
  actions.className = 'actions';
  const note = node('small','note');
  const footer = node('footer','footer');
  const slot = node('slot');
  slot.name = 'footer';
  const credit = node('a','attribution');
  credit.href = 'https://unm.ai/';
  credit.target = '_blank';
  credit.rel = 'noopener noreferrer';
  credit.append(icon('login'),'Secured by ',node('strong',null,'unm.ai'));
  footer.append(slot,credit);
  const extra = node('slot');
  extra.name = 'after';
  form.append(fields,error,submit,actions,note);
  card.append(header,title,intro,form,extra,footer);
  root.append(card);

  let phone,backup,otp,step,number='',busy=false,deadline=0;
  const magic = method === 'magicLink';
  const redeem = magic && auth.emailConfirmation();
  function label(text) {
    submit.replaceChildren(text);
    if (!busy) submit.append(icon('arrow'));
  }
  function action(text,fn) {
    const button = node('button','secondary',text);
    button.type = 'button';
    button.onclick = fn;
    actions.append(button);
    return button;
  }
  function field(name,type,pattern,autocomplete,placeholder) {
    const caption = node('label','label',t(name));
    const input = node('input','input '+name);
    const wrap = node('div','field');
    wrap.className = 'field';
    caption.htmlFor = input.id = name;
    Object.assign(input,{type,pattern,autocomplete,required:true,placeholder:t(placeholder)});
    input.setAttribute('aria-describedby','error');
    if (type === 'tel') {
      const prefix = node('span','prefix','+91');
      prefix.className = 'prefix';
      wrap.append(prefix);
      input.inputMode = 'numeric';
      input.setAttribute('aria-label',t(name)+' (+91)');
    }
    input.oninput = () => {
      input.removeAttribute('aria-invalid');
      error.textContent = '';
    };
    wrap.append(input);
    fields.append(caption,wrap);
    return input;
  }
  function initial() {
    clearInterval(host.timer);
    host.refreshTimer = null;
    otp = step = null;
    number = '';
    fields.replaceChildren();
    actions.replaceChildren();
    error.textContent = '';
    title.textContent = t(method);
    intro.textContent = t(method+'Hint',{host:location.hostname});
    if (['login','changePhone','recoverAccount'].includes(method)) {
      phone = field(method === 'login' ? 'phone' : 'newPhone','tel','[6-9][0-9]{9}','tel-national','placeholder');
    }
    if (method === 'recoverAccount') backup = field('backup','password','[a-f0-9]{32}','off','backupPlaceholder');
    if (method === 'login') note.textContent = t('loginNote');
    if (magic && !redeem) {
      intro.textContent = t('invalidLink');
      form.remove();
    }
    label(host.getAttribute('button-text') || t(magic ? 'confirm' : method === 'logout' ? 'signOut' : 'send'));
  }
  function challenge(next) {
    step = next;
    fields.replaceChildren();
    actions.replaceChildren();
    note.textContent = step === 'change' ? t('first') : step === 'new' ? t('second') : '';
    title.textContent = t(step === 'change' ? 'current' : ['new','recover'].includes(step) ? 'next' : 'check');
    const target = ['change','backup'].includes(step) ? t('currentNumber') : '+91 ••••••'+number.slice(-4);
    intro.textContent = t('sent',{number:target});
    otp = field('otp','text','[0-9]{6}','one-time-code','');
    otp.inputMode = 'numeric';
    otp.maxLength = 6;
    // One native field keeps autofill and paste intact across all six cells.
    if (style.sheet && !host.hasAttribute('unstyled')) {
      const row = otp.parentNode;
      row.className = 'digits';
      row.setAttribute('part','digits');
      const cells = Array.from({length:6},() => {
        const cell = node('span','digit');
        cell.setAttribute('aria-hidden','true');
        row.append(cell);
        return cell;
      });
      const update = () => cells.forEach((cell,i) => {
        cell.textContent = otp.value[i] || '';
        cell.classList.toggle('active',i === Math.min(5,otp.selectionStart ?? otp.value.length));
      });
      otp.addEventListener('input',() => {
        if (/\D/.test(otp.value)) otp.value = otp.value.replace(/\D/g,'');
        update();
      });
      for (const event of ['keyup','click','select']) otp.addEventListener(event,update);
      update();
    }
    otp.onpaste = event => {
      const text = event.clipboardData?.getData('text').trim().replace(/[ -]/g,'');
      if (/^\d{6}$/.test(text)) {
        event.preventDefault();
        otp.value = text;
        otp.dispatchEvent(new Event('input'));
      }
    };
    label(t('verify'));
    action(t('reset'),() => { if (!busy) { initial(); (phone || submit).focus(); } });
    if (['login','change','backup'].includes(step)) {
      deadline = Date.now()+30000;
      const resend = action('',() => { if (Date.now() >= deadline) run(true); });
      host.refreshTimer = () => {
        clearInterval(host.timer);
        const tick = () => {
          const seconds = Math.max(0,Math.ceil((deadline-Date.now())/1000));
          resend.disabled = busy || seconds > 0;
          resend.textContent = seconds ? t('wait',{seconds}) : t('resend');
          if (!seconds) clearInterval(host.timer);
        };
        if (host.isConnected) host.timer = setInterval(tick,1000);
        tick();
      };
      host.refreshTimer();
    }
    otp.focus();
  }
  function done(data) {
    const result = magic ? 'verified' : method === 'login' ? 'signedIn' : method === 'logout' ? 'signedOut' :
      method === 'createBackup' ? 'save' : 'updated';
    if ((result === 'signedIn' && !data.subject) || (result === 'save' && !/^[a-f0-9]{32}$/.test(data.backup || '')) ||
        (['updated','signedOut'].includes(result) && data.signedOut !== true)) throw new Error();
    fields.replaceChildren();
    phone = backup = otp = null;
    number = '';
    form.remove();
    mark.replaceChildren(icon('success'));
    title.textContent = t(result);
    intro.textContent = t(result+'Hint');
    if (result === 'save') {
      const code = node('code','recovery-code',data.backup);
      const hide = node('button','secondary',t('hide'));
      hide.type = 'button';
      hide.onclick = () => {
        code.textContent = '';
        code.remove();
        hide.remove();
        intro.textContent = t('hidden');
        title.focus();
      };
      extra.before(code,hide);
    }
    title.focus();
    host.dispatchEvent(new CustomEvent('unmai-success',{bubbles:true,detail:{method,subject:data.subject}}));
  }
  async function run(resend=false) {
    if (busy || !form.isConnected) return;
    if (!otp && phone) {
      phone.value = phone.value.replace(/[\s()-]/g,'').replace(/^\+91/,'');
      number = phone.value;
    }
    if (!resend) {
      for (const input of fields.querySelectorAll('input')) {
        if (!input.checkValidity()) {
          input.setAttribute('aria-invalid','true');
          error.textContent = t(input === otp ? 'invalidOtp' : input === backup ? 'invalidBackup' : 'invalidPhone');
          input.focus();
          return;
        }
      }
    }
    const previous = submit.textContent;
    const checking = Boolean(otp && !resend);
    error.textContent = '';
    busy = true;
    submit.disabled = true;
    form.setAttribute('aria-busy','true');
    for (const button of actions.children) button.disabled = true;
    label(t('busy'));
    for (const input of fields.querySelectorAll('input')) input.readOnly = true;
    try {
      const data = magic ? await redeem() : checking ? await auth.confirm(otp.value) : await auth[method](number,backup?.value);
      if (backup) backup.value = '';
      clearInterval(host.timer);
      host.refreshTimer = null;
      busy = false;
      if (data.step) {
        const expected = checking ? (step === 'change' ? 'new' : null) :
          {login:'login', changePhone:'change', createBackup:'backup', recoverAccount:'recover'}[method];
        if (data.step !== expected) throw new Error();
        challenge(data.step);
      } else {
        if (!magic && method !== 'logout' && (!checking || step === 'change')) throw new Error();
        done(data);
      }
    } catch (err) {
      if (magic) {
        form.remove();
        intro.textContent = t('linkError');
        intro.setAttribute('role','alert');
      } else {
        busy = false;
        label(previous);
        if (otp) {
          otp.value = '';
          otp.dispatchEvent(new Event('input'));
          otp.focus();
        }
        error.textContent = t(checking && err.status === 422 ? 'codeError' : err.status) || t('failed');
      }
    } finally {
      busy = false;
      submit.disabled = false;
      form.removeAttribute('aria-busy');
      for (const button of actions.children) button.disabled = false;
      for (const input of fields.querySelectorAll('input')) input.readOnly = false;
      host.refreshTimer?.();
    }
  }
  initial();
  form.onsubmit = event => {
    event.preventDefault();
    if (!magic) run();
  };
  if (magic) {
    submit.type = 'button';
    submit.onclick = event => { if (event.isTrusted) run(); };
  }
}
