const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {});
  try {
    const page = await browser.newPage({viewport:{width:375,height:812}});
    page.setDefaultTimeout(3500);
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    let method, attempts, previous;
    const calls = [];
    await page.route('**/*', route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.pathname === '/ui.mjs') return route.fulfill({path:path.resolve(__dirname,'../index.mjs'),contentType:'text/javascript'});
      if (req.method() === 'POST') {
        const action = url.pathname.split('/').pop();
        const body = req.postDataJSON();
        calls.push(action);
        if (action === 'confirm' && body.otp === '000000') return route.fulfill({status:422,json:{}});
        if (action !== 'confirm') {
          previous = action;
          attempts = 0;
          return route.fulfill({json:action==='logout'?{signedOut:true}:{step:action}});
        }
        const result = previous === 'login' ? {subject:'sample'} :
          previous === 'backup' ? {backup:'a'.repeat(32)} :
          previous === 'change' && !attempts++ ? {step:'new'} : {signedOut:true};
        return route.fulfill({json:result});
      }
      if (url.pathname === '/headless') return route.fulfill({contentType:'text/html',body:`
        <script type="module">import {auth} from '/ui.mjs?headless'; window.client=auth;</script>`});
      const custom = url.search === '?custom';
      const tag = 'unmai-'+method;
      return route.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
      <style>body{margin:0;display:grid;place-items:center;min-height:100vh;background:#f3f6fc}
      @media(prefers-color-scheme:dark){body{background:#090f1d}}
      ${tag}{width:calc(100% - 30px)}
      ${custom ? tag+'{--unmai-accent:#185548;--unmai-radius:12px;--unmai-heading:normal 34px/1.1 Georgia;--unmai-control-radius:6px} body{background:#f2f4ed}':''}
      </style>
      <${tag} ${custom?'brand="Northwind" button-text="Text me a code"':''}>
      ${custom?'<svg slot="logo" width="54" height="54" viewBox="0 0 54 54" fill="#185548"><circle cx="27" cy="27" r="27"/><path d="M9 32L22 15l9 13 5-7 9 12H9" fill="#edffdc"/></svg><span slot="footer">Northwind · Members</span>':''}
      </${tag}>
      <script>window.events=[];document.addEventListener('unmai-success',e=>window.events.push(e.detail.method));
      if(${custom})document.querySelector('${tag}').messages={login:'Welcome back',loginHint:'Sign in to manage your orders and returns.'};</script>
      <script type="module" src="/ui.mjs"></script>`});
    });
    const checkFooter = async () => {
      const credit = page.getByRole('link',{name:'Secured by unm.ai',exact:true});
      await credit.waitFor();
      assert.equal(await credit.getAttribute('href'),'https://unm.ai/');
      assert.equal(await credit.getAttribute('rel'),'noopener noreferrer');
    };
    const shot = async name => {
      await checkFooter();
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if (process.env.PREVIEW_DIR) await page.screenshot({path:path.join(process.env.PREVIEW_DIR,name+'.png'),fullPage:true});
    };
    const open = async (tag,options='') => {
      method=tag;
      await page.goto('https://shop.example.org/'+tag+options);
      await page.locator('h2').waitFor();
      await checkFooter();
    };
    const submit = () => page.locator('[part=submit]').click();
    const verify = async (code='123456') => {
      await page.locator('#otp').fill(code);
      await submit();
    };
    await open('login');
    await shot('login');
    assert(await page.locator('.prefix').evaluate(el=>el.clientHeight < 1.5*parseFloat(getComputedStyle(el).lineHeight)));
    await submit();
    await page.getByRole('alert').waitFor();
    assert.equal(calls.length,0);
    await page.locator('#phone').fill('+91 98765 43210');
    await submit();
    await page.getByText('Check your phone').waitFor();
    assert(await page.getByText('Resend in',{exact:false}).isDisabled());
    await verify('000000');
    await page.getByText(/invalid or expired/).waitFor();
    await shot('error');
    await page.evaluate(()=>{const now=Date.now(); Date.now=()=>now+31000});
    await page.getByText('Resend code',{exact:true}).click();
    await page.getByText(/Resend in/).waitFor();
    assert.deepEqual(calls,['login','confirm','login']);
    assert.equal(await page.locator('[part=digit]').count(),6);
    await page.locator('#otp').fill('123');
    await shot('otp');
    await page.locator('#otp').evaluate(input=>{
      const dt=new DataTransfer();dt.setData('text','012 345');
      input.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,cancelable:true}));
    });
    assert.equal(await page.locator('#otp').inputValue(),'012345');
    await submit();
    await page.getByText('Signed in.').waitFor();
    await shot('success');
    assert.deepEqual(await page.evaluate(()=>window.events),['login']);
    await open('change-phone');
    await page.locator('#newPhone').fill('9876543210');
    await submit();
    await page.getByText('Step 1 of 2').waitFor();
    await verify();
    await page.getByText('Step 2 of 2').waitFor();
    await verify();
    await page.getByText('Number updated').waitFor();
    await open('backup');
    await submit(); await verify();
    await page.getByText('a'.repeat(32)).waitFor();
    await page.getByText('Hide code').click();
    assert.equal(await page.locator('code').count(),0);
    await open('recover-account');
    await shot('recovery');
    await page.locator('#newPhone').fill('9876543210');
    await page.locator('#backup').fill('a'.repeat(32));
    await submit(); await verify();
    await page.getByText('Number updated').waitFor();
    await open('logout'); await submit();
    await page.getByText('Signed out.').waitFor();
    await page.setViewportSize({width:760,height:680});
    await open('login','?custom');
    await page.getByText('Welcome back').waitFor();
    await shot('branded');
    await page.emulateMedia({colorScheme:'dark'});
    await open('login'); await shot('dark');
    await open('magic-link','#unmai='+'b'.repeat(64));
    await shot('email');
    await page.goto('https://shop.example.org/headless');
    assert(await page.evaluate(async()=>{
      location.hash = 'unmai='+'a'.repeat(64);
      const confirm = window.client.emailConfirmation();
      return !location.hash && typeof confirm === 'function' && window.client.emailConfirmation() === null;
    }));
    assert(await page.evaluate(async()=>!customElements.get('unmai-login') && (await window.client.login('9876543210')).step === 'login'));
    assert.deepEqual(errors,[]);
    console.log('SDK form and headless checks passed');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1});
