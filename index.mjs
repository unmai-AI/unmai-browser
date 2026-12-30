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
    throw new Error(messages[response.status] || 'Unable to complete this request. Please try again.');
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
  logout: () => post('logout')
};

const components = {
  'unmai-login':['login','Sign in or sign up'],
  'unmai-change-phone':['changePhone','Change mobile number'],
  'unmai-backup':['createBackup','Create a new recovery code'],
  'unmai-recover-account':['recoverAccount','Recover account'],
  'unmai-logout':['logout','Sign out']
};
function element(tag,text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

for (const [tag,[method,title]] of Object.entries(components)) {
  if (customElements.get(tag)) continue;
  customElements.define(tag,class extends HTMLElement {
    connectedCallback() {
      if (this.childElementCount) return;
      const form = element('form');
      const status = element('p');
      status.setAttribute('role','status');
      const button = element('button',title);
      const reset = element('button','Start again');
      reset.type = 'button';
      reset.hidden = true;
      reset.onclick = () => {this.replaceChildren(); this.connectedCallback();};
      const fields = element('div');
      function field(label,type,pattern,autocomplete) {
        const input = element('input');
        const wrapper = element('label',label+' ');
        Object.assign(input,{type,pattern,autocomplete,required:true});
        wrapper.append(input);
        fields.append(wrapper);
        return input;
      }
      let phone,backup,otp;
      if (['login','changePhone','recoverAccount'].includes(method)) {
        phone = field(method === 'login' ? 'Mobile (+91)' : 'New mobile (+91)','tel','[6-9][0-9]{9}','tel-national');
      }
      if (method === 'recoverAccount') backup = field('Saved recovery code','password','[a-f0-9]{32}','off');
      if (method === 'createBackup') status.textContent = 'After verification, your previous recovery code will stop working.';
      form.append(fields,button,reset);
      this.append(form,status);
      form.onsubmit = async event => {
        event.preventDefault();
        if (button.disabled) return;
        button.disabled = reset.disabled = true;
        try {
          const data = otp ? await auth.confirm(otp.value) : await auth[method](phone?.value,backup?.value);
          fields.replaceChildren();
          if (data.step) {
            const target = ['backup','change'].includes(data.step) ? 'current' : data.step === 'login' ? 'mobile' : 'new mobile';
            otp = field('Code sent to your '+target+' number','text','[0-9]{6}','one-time-code');
            otp.inputMode = 'numeric';
            reset.hidden = false;
            button.textContent = 'Verify code';
            status.textContent = 'Your code expires in five minutes.';
            otp.focus();
            return;
          }
          form.remove();
          if (data.backup) {
            status.textContent = 'Save this one-time recovery code privately. ';
            const hide = element('button','Hide code');
            hide.type = 'button';
            hide.onclick = () => {status.textContent = 'Recovery code hidden.';};
            status.append(element('code',data.backup),hide);
          } else {
            status.textContent = data.subject ? 'Signed in.' : method === 'logout' ? 'Signed out.' : 'Number updated. Sign in with your new number.';
          }
          this.dispatchEvent(new CustomEvent('unmai-success',{bubbles:true, detail:{method,subject:data.subject}}));
        } catch (error) {
          status.textContent = error.message;
          if (otp) otp.value = '';
        } finally {
          button.disabled = reset.disabled = false;
        }
      };
    }
  });
}

// Place on the dedicated HTTPS callback page, before any third-party scripts.
// The business backend retrieves the pending verification ID from its session.
if (!customElements.get('unmai-magic-link')) {
  customElements.define('unmai-magic-link', class extends HTMLElement {
    connectedCallback() {
      if (this.childElementCount) return;
      const match = /^#unmai=([a-f0-9]{64})$/.exec(location.hash);
      if (location.hash.startsWith('#unmai=')) history.replaceState(null, '', location.pathname);
      const status = element('p');
      status.setAttribute('role','status');
      this.append(status);
      if (!match || location.protocol !== 'https:') {
        status.textContent = 'Open the link from your email or enter the code in your original browser.';
        return;
      }
      const button = element('button',this.getAttribute('button-text') || 'Confirm');
      button.type = 'button';
      status.textContent = 'Confirm your email for '+location.hostname+' only if you requested this link.';
      this.append(button);
      button.onclick = async event => {
        if (!event.isTrusted || button.disabled) return;
        button.disabled = true;
        try {
          const result = await post('magic-link', {magic_token:match[1]});
          if (result?.verified !== true) throw new Error();
          status.textContent = 'Email verified.';
          this.dispatchEvent(new CustomEvent('unmai-success',{bubbles:true,detail:{method:'magicLink'}}));
        } catch {
          status.textContent = 'Unable to confirm. Try the code in your original browser or request a new email.';
        } finally {
          match[1] = '';
          button.remove();
        }
      };
    }
  });
}
