const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {});
try{
const page=await b.newPage();
page.setDefaultTimeout(3000);
const token='c'.repeat(64), sent=[];
await page.route('**/*',r=>{
 const req=r.request();
 if(req.url().endsWith('/browser.mjs'))return r.fulfill({path:'index.mjs',contentType:'text/javascript'});
 if(req.method()==='POST'){
   sent.push([req.url(),req.postDataJSON()]);
   return r.fulfill({json:{verified:true}});
 }
 return r.fulfill({contentType:'text/html',body:'<script type="module" src="/browser.mjs"></script><unmai-magic-link></unmai-magic-link>'});
});
await page.goto('https://shop.example.org/confirm-email#unmai='+token);
await page.getByText('Confirm',{exact:true}).waitFor();
assert.equal(page.url(),'https://shop.example.org/confirm-email');
assert.equal(sent.length,0);
await page.locator('button').evaluate(e=>e.click());
assert.equal(sent.length,0);
await page.locator('button').click();
await page.getByText('Email verified.').waitFor();
assert.deepEqual(sent,[['https://shop.example.org/auth/magic-link',{magic_token:token}]]);
await page.reload();
assert.equal(await page.locator('button').count(),0);
console.log('Magic link Chromium checks passed');
}finally{await b.close();}
})();
