// Offline APK build (no Gradle / no Android SDK needed): web bundle -> apktool template -> zipalign -> apksigner v1+v2+v3 -> verification.
// usage: node scripts/build-apk.mjs [--mon=off|test] [--out=../APK/MySupermarket-1.0.0.apk] [--ks=../Keystore/mysupermarket-release.jks] [--alias=mysupermarket]
// Secrets: the keystore password is read from env MS_KS_PASS, or (fallback) from ../Keystore/KEYSTORE_INFO.txt. It is never printed, never written to Source.
// The debug key is refused. Pinned tools (SHA-256) live in TOOLS_DIR (default /home/claude/tools).
import fs from 'fs'; import path from 'path'; import os from 'os'; import crypto from 'crypto'; import { execFileSync, spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : d; };
const mon = arg('mon', 'off'); if (!['off', 'test'].includes(mon)) throw new Error('--mon must be off|test');
const TOOLS = process.env.TOOLS_DIR || '/home/claude/tools';
const PIN = { 'apktool_2.11.1.jar': '56d59c524fc764263ba8d345754d8daf55b1887818b15cd3b594f555d249e2db', 'uber-apk-signer-1.3.0.jar': 'e1299fd6fcf4da527dd53735b56127e8ea922a321128123b9c32d619bba1d835' };
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const versionName = pkg.version + (mon === 'test' ? '-test' : '');
const versionCode = String(pkg.build || 10000);
const ksPath = path.resolve(root, arg('ks', '../Keystore/mysupermarket-release.jks'));
const alias = arg('alias', 'mysupermarket');
const outApk = path.resolve(root, arg('out', `../APK/MySupermarket-${versionName}.apk`));
const log = (m) => console.log(m);
const die = (m) => { console.error('ERROR: ' + m); process.exit(1); };
const run = (cmd, args, opt = {}) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 << 20, ...opt }); if (r.status !== 0 && !opt.allowFail) die(`${cmd} ${args.slice(0, 3).join(' ')} failed:\n${(r.stdout || '').slice(-1500)}\n${(r.stderr || '').slice(-1500)}`); return (r.stdout || '') + (r.stderr || ''); };
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

// ---- 0. preconditions
for (const [f, h] of Object.entries(PIN)) { const p = path.join(TOOLS, f); if (!fs.existsSync(p)) die('missing tool ' + p); if (sha(p) !== h) die('SHA-256 mismatch for ' + f + ' (tool is not the pinned release)'); }
log('tools verified against pinned SHA-256: ' + Object.keys(PIN).join(', '));
const aapt2 = path.join(TOOLS, 'apktool_x/prebuilt/linux/aapt2_64');
if (!fs.existsSync(aapt2)) { // aapt2 ships inside the (hash-verified) apktool jar
  fs.mkdirSync(path.join(TOOLS, 'apktool_x'), { recursive: true });
  run('unzip', ['-o', '-q', path.join(TOOLS, 'apktool_2.11.1.jar'), 'prebuilt/linux/aapt2_64', '-d', path.join(TOOLS, 'apktool_x')]);
}
if (!fs.existsSync(aapt2)) die('aapt2 missing: ' + aapt2); fs.chmodSync(aapt2, 0o755);
const zipalign = path.join(TOOLS, 'zip/linux-zipalign-33_0_2'); const zaLib = path.join(TOOLS, 'zip/binary-lib/linux-lib64-33_0_2');
if (!fs.existsSync(zipalign)) { // extract the zipalign that ships inside uber-apk-signer
  fs.mkdirSync(path.join(TOOLS, 'zip'), { recursive: true });
  run('unzip', ['-o', '-q', path.join(TOOLS, 'uber-apk-signer-1.3.0.jar'), 'linux-zipalign*', 'binary-lib/linux-lib64-33_0_2/*', '-d', path.join(TOOLS, 'zip')]); fs.chmodSync(zipalign, 0o755);
}
if (!fs.existsSync(ksPath)) die('release keystore not found: ' + ksPath + ' (the debug key is never used as a fallback)');
let pass = process.env.MS_KS_PASS;
if (!pass) { const info = path.join(path.dirname(ksPath), 'KEYSTORE_INFO.txt'); if (fs.existsSync(info)) { const m = /storePassword:\s*(\S+)/.exec(fs.readFileSync(info, 'utf8')); if (m) pass = m[1]; } }
if (!pass) die('keystore password not provided (env MS_KS_PASS)');
const env = { ...process.env, MS_KS_PASS: pass };
const kl = run('keytool', ['-list', '-v', '-keystore', ksPath, '-storepass:env', 'MS_KS_PASS', '-alias', alias], { env });
const owner = (/Owner:\s*(.*)/.exec(kl) || [])[1] || '';
if (/android debug|CN=Android/i.test(owner)) die('refusing to sign with the Android debug key');
if (!/CN=Hamid Yarali/.test(owner)) die('unexpected keystore owner: ' + owner);
log('release key owner: ' + owner);

// ---- 1. web payload
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ms-apk-'));
const web = path.join(work, 'web');
run('node', [path.join(root, 'scripts/build-web.mjs'), '--mon=' + mon, '--out=' + web]);
// ---- 2. apktool project from the template
const proj = path.join(work, 'proj'); fs.cpSync(path.join(root, 'android-shell'), proj, { recursive: true });
fs.rmSync(path.join(proj, 'apktool.yml.tpl'));
fs.writeFileSync(path.join(proj, 'apktool.yml'), fs.readFileSync(path.join(root, 'android-shell/apktool.yml.tpl'), 'utf8').replace('@VERSION_CODE@', versionCode).replace('@VERSION_NAME@', versionName));
fs.cpSync(web, path.join(proj, 'assets/www'), { recursive: true });
if (mon === 'test') for (const f of ['values/strings.xml', 'values-fa/strings.xml']) { const p = path.join(proj, 'res', f); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/(<string name="app_name">)(.*?)(<\/string>)/, '$1$2 TEST$3')); }
const unsigned = path.join(work, 'unsigned.apk');
run('java', ['-jar', path.join(TOOLS, 'apktool_2.11.1.jar'), 'b', proj, '-o', unsigned, '--aapt', aapt2]);
log('apktool build OK (' + (fs.statSync(unsigned).size / 1024).toFixed(0) + ' KB unsigned)');
// ---- 3. zipalign, then sign (v1+v2+v3)
const aligned = path.join(work, 'aligned.apk');
run(zipalign, ['-p', '-f', '4', unsigned, aligned], { env: { ...process.env, LD_LIBRARY_PATH: zaLib } });
fs.mkdirSync(path.dirname(outApk), { recursive: true });
const signer = ['-cp', path.join(TOOLS, 'uber-apk-signer-1.3.0.jar'), 'com.android.apksigner.ApkSignerTool'];
run('java', [...signer, 'sign', '--ks', ksPath, '--ks-key-alias', alias, '--ks-pass', 'env:MS_KS_PASS', '--key-pass', 'env:MS_KS_PASS', '--min-sdk-version', '24', '--v1-signing-enabled', 'true', '--v2-signing-enabled', 'true', '--v3-signing-enabled', 'true', '--out', outApk, aligned], { env });
for (const x of [outApk + '.idsig']) if (fs.existsSync(x)) fs.rmSync(x);
// ---- 4. verification (fails the build on any deviation)
const problems = []; const chk = (c, m) => { if (!c) problems.push(m); else log('  ok  ' + m); };
const ver = run('java', [...signer, 'verify', '--verbose', '--print-certs', '--min-sdk-version', '24', outApk]);
chk(/Verifies/.test(ver), 'apksigner verify: Verifies');
// v1 is only evaluated by platforms < 24, so it is verified for the API 21-23 range
const ver1 = run('java', [...signer, 'verify', '--verbose', '--min-sdk-version', '21', '--max-sdk-version', '23', outApk]);
chk(/v1 scheme \(JAR signing\):\s*true/.test(ver1), 'signature scheme v1 (JAR, checked as API 21-23)');
chk(/v2 scheme \(APK Signature Scheme v2\):\s*true/.test(ver), 'signature scheme v2');
chk(/v3 scheme \(APK Signature Scheme v3\):\s*true/.test(ver), 'signature scheme v3');
const dn = (/certificate DN:\s*(.*)/.exec(ver) || [])[1] || '';
chk(/CN=Hamid Yarali/.test(dn) && !/Android Debug/i.test(dn), 'signer = release key (' + dn + ')');
const za = run(zipalign, ['-c', '-p', '-v', '4', outApk], { env: { ...process.env, LD_LIBRARY_PATH: zaLib }, allowFail: true });
chk(/Verification succesful|Verification successful/i.test(za), 'zipalign -c (4-byte, page-aligned .so)');
const badging = run(aapt2, ['dump', 'badging', outApk]);
chk(new RegExp(`package: name='com.hamidyarali.mysupermarket' versionCode='${versionCode}' versionName='${versionName}'`).test(badging), `package/versionCode ${versionCode}/versionName ${versionName}`);
chk(!/uses-permission/.test(badging), 'no <uses-permission> at all');
chk(/minSdkVersion:'24'/.test(badging) && /targetSdkVersion:'34'/.test(badging), 'minSdk 24 / targetSdk 34');
chk(!/native-code/.test(badging), 'no native libraries');
const xml = run(aapt2, ['dump', 'xmltree', '--file', 'AndroidManifest.xml', outApk]);
chk(/android:debuggable\([^)]*\)=false/.test(xml), 'android:debuggable=false');
chk(/android:allowBackup\([^)]*\)=false/.test(xml), 'android:allowBackup=false');
chk(/android:usesCleartextTraffic\([^)]*\)=false/.test(xml), 'usesCleartextTraffic=false');
chk(/android:hardwareAccelerated\([^)]*\)=true/.test(xml), 'hardwareAccelerated=true');
chk(/android:supportsRtl\([^)]*\)=true/.test(xml) && /android:extractNativeLibs\([^)]*\)=false/.test(xml), 'supportsRtl=true, extractNativeLibs=false');
chk(!/uses-permission|<permission/.test(xml), 'no permission elements in the manifest');
const listing = run('unzip', ['-l', outApk]);
chk(/assets\/www\/game\.js/.test(listing) && /assets\/www\/index\.html/.test(listing), 'payload present (assets/www/game.js, index.html)');
chk(!/\.jks|keystore|\.map\b/i.test(listing), 'no keystore / source maps inside the APK');
chk(!listing.split('\n').some((l) => /lib\/.*\.so/.test(l)), 'no .so files in the APK');
if (problems.length) { for (const p of problems) console.error('FAIL ' + p); die('verification failed'); }
// ---- 5. sidecar files
const out = fs.readFileSync(outApk); const digest = crypto.createHash('sha256').update(out).digest('hex');
fs.writeFileSync(outApk + '.sha256', `${digest}  ${path.basename(outApk)}\n`);
const cert = run('keytool', ['-printcert', '-jarfile', outApk]);
fs.writeFileSync(path.join(path.dirname(outApk), `CERTIFICATE-${versionName}.txt`), `Signing certificate of ${path.basename(outApk)}\n(extracted with: keytool -printcert -jarfile ${path.basename(outApk)})\n\n` + cert.split('\n').filter((l) => !/JAVA_TOOL|_JAVA_OPTIONS|Warning|JAR signed|keytool/i.test(l)).join('\n') + '\n');
fs.rmSync(work, { recursive: true, force: true });
log(`\nAPK ready: ${outApk}\nsize: ${(out.length / 1048576).toFixed(2)} MB\nsha256: ${digest}`);
