import fs from 'node:fs';
import path from 'node:path';
import { remote } from 'webdriverio';

const platform = (process.env.PLATFORM ?? 'android').toLowerCase();
const siteUrl = process.env.SITE_URL ?? 'https://www.arterbys.com/?wizard=mappa-stellare';
const outDir = path.resolve(process.env.OUTPUT_DIR ?? `evidence/keyboard-${platform}`);
fs.mkdirSync(outDir, { recursive: true });

const cleanEnv = (value) => value?.trim().replace(/^"(.*)"$/, '$1');
const iosDeviceName = cleanEnv(process.env.IOS_DEVICE_NAME) ?? 'iPhone 16';
const iosUdid = cleanEnv(process.env.IOS_UDID);

const capabilities = platform === 'ios'
  ? {
      platformName: 'iOS',
      browserName: 'Safari',
      'appium:automationName': 'XCUITest',
      'appium:deviceName': iosDeviceName,
      'appium:enforceFreshSimulatorCreation': true,
      'appium:shutdownOtherSimulators': true,
      ...(process.env.IOS_PLATFORM_VERSION ? { 'appium:platformVersion': process.env.IOS_PLATFORM_VERSION } : {}),
      'appium:nativeWebTap': true,
      'appium:safariAllowPopups': true,
      'appium:autoAcceptAlerts': true,
      'appium:simulatorStartupTimeout': 180000,
      'appium:newCommandTimeout': 180,
    pageLoadStrategy: 'eager',
      'appium:wdaLaunchTimeout': 180000,
      'appium:wdaConnectionTimeout': 180000,
      'appium:useNewWDA': true,
      'appium:wdaStartupRetries': 4,
      'appium:wdaStartupRetryInterval': 20000,
      'appium:usePrebuiltWDA': false,
      'appium:noReset': false,
      'appium:fullReset': false,
      'appium:safariIgnoreFraudWarning': true,
      'appium:preventWDAAttachments': true,
      'appium:showXcodeLog': true,
      'appium:wdaLocalPort': 8100,
    }
  : {
      platformName: 'Android',
      browserName: 'Chrome',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': 'Android Emulator',
      'appium:udid': process.env.ANDROID_UDID ?? 'emulator-5554',
      'appium:chromedriverAutodownload': true,
      'appium:hideKeyboard': false,
      'appium:unicodeKeyboard': false,
      'appium:resetKeyboard': false,
      'appium:newCommandTimeout': 180,
    pageLoadStrategy: 'eager',
      'appium:uiautomator2ServerLaunchTimeout': 120000,
      'appium:adbExecTimeout': 120000,
      'appium:autoGrantPermissions': true,
      'goog:chromeOptions': { args: ['--no-first-run', '--disable-fre', '--disable-default-apps'] },
    };

const fields = [
  { id: 'smCity', label: 'Luogo', text: "Città dell'Aquila" },
  { id: 'smTitle', label: 'Titolo', text: "Marco e Città dell'Aquila" },
  { id: 'smSub', label: 'Dedica', text: 'Sotto questo cielo, per sempre.' },
];

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const results = [];
let driver;

async function metrics(fieldId) {
  return driver.execute((id) => {
    const root = document.querySelector('.ab-wiz-root');
    const stage = document.querySelector('[data-role="stage"]');
    const field = document.getElementById(id);
    const fine = [...document.querySelectorAll('.ab-wiz-root button')]
      .find(button => button.textContent.trim() === 'Fine');
    const rect = element => element ? element.getBoundingClientRect().toJSON() : null;
    return {
      url: location.href,
      title: document.title,
      inner: [innerWidth, innerHeight],
      visualViewport: window.visualViewport ? {
        width: visualViewport.width,
        height: visualViewport.height,
        offsetTop: visualViewport.offsetTop,
        scale: visualViewport.scale,
      } : null,
      virtualKeyboard: 'virtualKeyboard' in navigator ? {
        boundingRect: navigator.virtualKeyboard.boundingRect.toJSON(),
        overlaysContent: navigator.virtualKeyboard.overlaysContent,
      } : null,
      activeId: document.activeElement?.id ?? null,
      fieldValue: field?.value ?? null,
      fieldRect: rect(field),
      fineRect: rect(fine),
      rootClass: root?.className ?? null,
      stageClass: stage?.className ?? null,
      stageRect: rect(stage),
      loupeStageHeight: root?.style.getPropertyValue('--ab-loupe-stage-h') ?? null,
    };
  }, fieldId);
}

async function keyboardShown() {
  try {
    return await driver.execute('mobile: isKeyboardShown');
  } catch {
    return null;
  }
}

try {
  for (let attempt = 1; ; attempt++) {
    try {
      driver = await remote({
        hostname: '127.0.0.1',
        port: 4723,
        path: '/',
        logLevel: 'info',
        connectionRetryCount: 3,
        connectionRetryTimeout: 300000,
        waitforTimeout: 30000,
        capabilities,
      });
      break;
    } catch (error) {
      if (attempt >= 6) throw error;
      console.log(`Sessione tentativo ${attempt} fallito, riprovo tra 20s`);
      await sleep(20000);
    }
  }

  await driver.setTimeout({ pageLoad: 30000, script: 60000 });
  try {
    const probe = await fetch(siteUrl, { signal: AbortSignal.timeout(20000) });
    console.log(`::notice title=Probe rete ${platform}::HTTP ${probe.status} ${probe.url}`);
  } catch (e) { console.log(`::warning title=Probe rete ${platform}::${String(e.message).slice(0,500)}`); }
  await driver.url('about:blank');
  await driver.execute((url) => { location.href = url; }, siteUrl);
  let loaded = false;
  for (let i = 0; i < 45 && !loaded; i++) {
    await sleep(2000);
    try { loaded = await driver.execute(() => document.readyState !== 'loading' && document.body && document.body.innerText.length > 20); } catch {}
  }
  if (!loaded) throw new Error(`Pagina non caricata entro 90s: ${siteUrl}`);
  await driver.waitUntil(
    async () => driver.execute(() => document.readyState === 'complete'),
    { timeout: 60000, timeoutMsg: 'Pagina non caricata entro 60 secondi' },
  );
  await sleep(3500);

  const personalize = await driver.$("//button[contains(normalize-space(.), 'Personalizza i dati')]");
  await personalize.waitForDisplayed({ timeout: 30000 });
  await personalize.click();
  await sleep(1200);
  const uiState = await driver.execute(() => ({
    url: location.href,
    root: document.querySelector('.ab-wiz-root')?.className ?? null,
    buttons: [...document.querySelectorAll('button')].filter(b => b.getBoundingClientRect().width > 0).map(b => b.textContent.trim()).slice(0, 30),
    fields: [...document.querySelectorAll('input,textarea')].map(el => ({ id: el.id, display: getComputedStyle(el).display, visibility: getComputedStyle(el).visibility, rect: el.getBoundingClientRect().toJSON() })),
  }));
  console.log(`::notice title=Stato editor ${platform}::${JSON.stringify(uiState).replaceAll('%','%25').slice(0,3000)}`);
  await driver.execute(() => {
    const pill = [...document.querySelectorAll('.ab-wiz-root button')].find(b => b.textContent.includes('Luogo'));
    pill?.click();
  });
  await sleep(800);
  await driver.saveScreenshot(path.join(outDir, '01-editor.png'));

  for (const field of fields) {
    await driver.execute((label) => {
      const pill = [...document.querySelectorAll('.ab-wiz-root button')].find(b => b.textContent.includes(label));
      pill?.click();
    }, field.label);
    await sleep(500);
    const element = await driver.$(`#${field.id}`);
    await element.waitForExist({ timeout: 30000 });
    await driver.execute((id) => document.getElementById(id)?.scrollIntoView({ block: 'center' }), field.id);
    await element.waitForDisplayed({ timeout: 30000 });
    await element.click();
    await sleep(1200);

    // Clear through the DOM only to prepare the test; typing itself is key-by-key.
    await driver.execute((id) => {
      const input = document.getElementById(id);
      input.focus();
      input.value = '';
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }));
    }, field.id);
    await sleep(300);

    if (platform === 'android') {
      for (const ch of field.text) { await driver.keys(ch); await sleep(60); }
    } else {
      await element.addValue(field.text);
    }
    await sleep(1200);

    const shown = await keyboardShown();
    const state = await metrics(field.id);
    const visualHeight = state.visualViewport?.height ?? state.inner[1];
    const checks = {
      keyboardShown: shown,
      activeField: state.activeId === field.id,
      keyboardMode: state.rootClass?.includes('kbd-open') ?? false,
      loupeActive: state.stageClass?.includes('is-loupe-active') ?? false,
      fieldVisibleAboveKeyboard: Boolean(state.fieldRect && state.fieldRect.bottom <= visualHeight + 2),
      fineVisible: Boolean(state.fineRect && state.fineRect.bottom <= visualHeight + 2),
      textPreserved: state.fieldValue === field.text,
    };
    const passed = checks.activeField && checks.keyboardMode && checks.loupeActive &&
      checks.fieldVisibleAboveKeyboard && checks.fineVisible && checks.textPreserved &&
      shown !== false;

    await driver.saveScreenshot(path.join(outDir, `02-${field.id}-tastiera.png`));
    results.push({ field: field.label, id: field.id, passed, checks, state });
    console.log(`${passed ? 'PASS' : 'FAIL'} ${field.label}`, JSON.stringify(checks));
    if (!passed) console.log(`::error title=Tastiera ${platform} ${field.label}::${JSON.stringify(checks)} stato=${JSON.stringify(state)}`);
  }
} catch (error) {
  results.push({ fatalError: String(error?.stack ?? error) });
  console.log(`::error title=Tastiera ${platform} errore::${String(error?.message ?? error).replaceAll('%','%25').replaceAll('\n','%0A').slice(0,1500)}`);
  if (driver) {
    try { await driver.saveScreenshot(path.join(outDir, '99-errore.png')); } catch {}
  }
  throw error;
} finally {
  const report = {
    platform,
    siteUrl,
    generatedAt: new Date().toISOString(),
    passed: results.length === fields.length && results.every(result => result.passed),
    results,
  };
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  const markdown = [
    `# Tastiera ${platform} — ARTERBY'S`,
    '',
    `Esito: **${report.passed ? 'PASS' : 'FAIL'}**`,
    '',
    ...results.map(result => result.fatalError
      ? `- Errore fatale: ${result.fatalError}`
      : `- ${result.passed ? 'PASS' : 'FAIL'} ${result.field}: tastiera=${result.checks.keyboardShown}, lente=${result.checks.loupeActive}, campo visibile=${result.checks.fieldVisibleAboveKeyboard}, Fine visibile=${result.checks.fineVisible}, testo=${result.checks.textPreserved}`),
    '',
  ].join('\n');
  fs.writeFileSync(path.join(outDir, 'report.md'), markdown);
  if (driver) await driver.deleteSession().catch(() => {});
  if (!report.passed) process.exitCode = 1;
}
