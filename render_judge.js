const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const buildDir = path.resolve('runs/2026-05-16_ai-outbound-cohort/builds/angle_2/round_0');
  const fileUrl = 'file:///' + buildDir.split(path.sep).join('/') + '/index.html';
  console.log('URL:', fileUrl);

  // Desktop
  const ctxD = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pageD = await ctxD.newPage();
  await pageD.goto(fileUrl);
  await pageD.waitForLoadState('networkidle');
  await pageD.screenshot({ path: path.join(buildDir, 'screenshot_desktop.png'), fullPage: true });
  await pageD.screenshot({ path: path.join(buildDir, 'screenshot_desktop_fold.png'), fullPage: false });

  // Mobile
  const ctxM = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  const pageM = await ctxM.newPage();
  await pageM.goto(fileUrl);
  await pageM.waitForLoadState('networkidle');
  await pageM.screenshot({ path: path.join(buildDir, 'screenshot_mobile.png'), fullPage: true });
  await pageM.screenshot({ path: path.join(buildDir, 'screenshot_mobile_fold.png'), fullPage: false });

  await browser.close();
  console.log('OK');
})().catch(e => { console.error(e); process.exit(1); });
