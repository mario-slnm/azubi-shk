const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 2, colorScheme: 'light' });
  await p.goto('file://' + require('path').resolve(__dirname, '../../index.html') + '', { waitUntil: 'load' });
  await p.waitForTimeout(800);
  const O = require('path').join(__dirname, 'assets') + '/';
  const tab = async (t) => { await p.click(`nav [data-t="${t}"]`); await p.waitForTimeout(400); };
  await p.screenshot({ path: O + 'heizung.png' });
  await p.click('[data-id="hz-sich"]'); await p.waitForTimeout(400); await p.screenshot({ path: O + 'heizung-merk.png' });
  await tab('sanitaer'); await p.screenshot({ path: O + 'sanitaer.png' });
  await p.click('[data-id="sa-obj"]'); await p.waitForTimeout(400); await p.screenshot({ path: O + 'sanitaer-merk.png' });
  await tab('klima'); await p.screenshot({ path: O + 'klima.png' });
  await p.click('[data-id="kl-split"]'); await p.waitForTimeout(400); await p.screenshot({ path: O + 'klima-merk.png' });
  await tab('bauteile'); await p.screenshot({ path: O + 'bauteile.png' });
  const it = await p.$('#dbL .it'); if (it) { await it.click(); await p.waitForTimeout(400); }
  await p.screenshot({ path: O + 'bauteile-detail.png' });
  await b.close();
})();
