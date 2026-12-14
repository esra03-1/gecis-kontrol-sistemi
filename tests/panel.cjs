const { MongoMemoryServer } = require('mongodb-memory-server-core');
const assert = require('node:assert/strict');
const mongoose = require('../backend/node_modules/mongoose');
const crypto = require('node:crypto');
(async () => {
  // Bu test sadece geçici bir veritabanında çalışır. Harici URI kullanılmaz.
  process.env.CLIENT_ORIGIN = 'http://127.0.0.1:5173';
  const db = await MongoMemoryServer.create({ instance: { ip: '127.0.0.1' } });
  process.env.MONGO_URI = db.getUri();
  for (const name of [
    'AUTH_SECRET',
    ...['ADMIN', 'MANAGER', 'TECH', 'SECURITY'].map((i) => 'DEFAULT_' + i + '_PASSWORD'),
  ])
    process.env[name] = crypto.randomBytes(32).toString('hex');
  const server = require('../backend/src/app').listen(0, '127.0.0.1');
  try {
    await new Promise((resolve) => server.once('listening', resolve));
    const url = 'http://127.0.0.1:' + server.address().port + '/api';
    const login = await fetch(url + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@geciskontrol.com',
        password: process.env.DEFAULT_ADMIN_PASSWORD,
      }),
    });
    assert.equal(login.status, 200);
    const { data } = await login.json();
    const headers = { authorization: 'Bearer ' + data.token };
    const Alarm = require('../backend/src/models/Alarm');
    const User = require('../backend/src/models/User'),
      Door = require('../backend/src/models/Door'),
      Log = require('../backend/src/models/AccessLog');
    const ago = (m) => new Date(Date.now() - m * 60000);
    const users = await User.insertMany(
      [
        'Deniz Kaya',
        'Ada Yıldız',
        'Can Eren',
        'Duru Akın',
        'Ege Çelik',
        'İpek Demir',
        'Arda Aydın',
        'Ela Işık',
      ].map((n, i) => ({
        firstName: n.split(' ')[0],
        lastName: n.split(' ')[1],
        email: 'sakin' + (i + 1) + '@example.org',
        cardId: 'DEMO-00' + (i + 1),
        apartmentNo: (i < 4 ? 'A' : 'B') + '-' + (i + 1),
        isActive: i !== 6,
      })),
    );
    const doors = await Door.insertMany(
      ['Ana Giriş', 'A Blok', 'B Blok', 'Otopark', 'Spor Salonu', 'Bahçe Kapısı'].map((name, i) => ({
        name,
        code: 'K0' + (i + 1),
        deviceCode: 'GKS-10' + (i + 1),
        doorType: ['turnstile', 'door', 'door', 'barrier', 'turnstile', 'door'][i],
        location: [
          'Güvenlik noktası',
          'A Blok giriş katı',
          'B Blok giriş katı',
          'Kuzey girişi',
          'Sosyal tesis',
          'Güney girişi',
        ][i],
        status: i === 5 ? 'maintenance' : 'active',
        isActive: i !== 5,
        lastMovement: ago(i * 4 + 2),
      })),
    );
    await Log.insertMany(
      users.map((u, i) => ({
        user: u._id,
        door: doors[i % 5]._id,
        accessTime: ago(2 + i * 4),
        accessMethod: i % 3 ? 'card' : 'face',
        accessStatus: i === 1 || i === 6 ? 'denied' : 'granted',
        reason: i === 1 ? 'Kart yetkisi sona erdi' : i === 6 ? 'Hesap pasif' : 'Geçiş izni verildi',
      })),
    );
    await Alarm.insertMany(
      ['Kart yetkisi sona erdi', 'Yetkisiz kart denemesi', 'Tekrarlanan geçiş denemesi'].map(
        (title, i) => ({
          title,
          userName: ['Ada Yıldız', 'Arda Aydın', 'Can Eren'][i],
          doorName: doors[[1, 1, 3][i]].name,
          alarmType: ['expired_permission', 'unauthorized_card', 'repeated_failure'][i],
          priority: ['high', 'critical', 'medium'][i],
          status: ['new', 'reviewing', 'resolved'][i],
          occurredAt: ago([6, 26, 63][i]),
          description: title,
        }),
      ),
    );
    // Vite'ın üretim derlemesini gerçek Express API'sine bağla.
    const { preview } = await import('../frontend/node_modules/vite/dist/node/index.js');
    const { chromium } = require('playwright-core');
    process.chdir(require('node:path').resolve(__dirname, '../frontend'));
    const ui = await preview({
      envDir: false,
      preview: {
        host: '127.0.0.1',
        port: 5173,
        strictPort: true,
        proxy: { '/api': { target: url.slice(0, -4) } },
      },
    });
    let browser;
    try {
      browser = await chromium.launch({ channel: 'chrome', headless: true });
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
        locale: 'tr-TR',
        reducedMotion: 'reduce',
      });
      page.setDefaultTimeout(9000);

      const errors = [];
      await page.route('**/*', (route) => {
        if (new URL(route.request().url()).origin === 'http://127.0.0.1:5173') return route.continue();
        return route.abort();
      });
      page.on('response', (r) => {
        if (r.status() >= 500) errors.push(r.status() + ' ' + new URL(r.url()).pathname);
      });
      const base = 'http://127.0.0.1:5173/';
      page.on('pageerror', (e) => errors.push(e.message));

      const btn = (n, l = page) => l.getByRole('button', { name: n, exact: true }).first();
      const click = (n, l) => btn(n, l).click();
      const row = (n) => page.locator('tbody tr').filter({ hasText: n }).first();
      const modal = page.locator('[role=dialog]').first();
      const wait = async (locator) => locator.waitFor({ state: 'visible' });
      const close = async () => modal.waitFor({ state: 'hidden' });
      const go = async (path) => {
        await page.goto(base + path);
        await page.waitForLoadState('networkidle');
      };
      async function check(name, fn) {
        try {
          await fn();
          console.log('PASS', name);
        } catch (e) {
          errors.push(name);
          console.log(
            'FAIL',
            name,
            e.message.slice(0, 245),
            (await page.locator('[role=alert]').allTextContents()).join(' ').slice(0, 120),
          );
        }
      }
      await page.goto(base + 'login');
      await page.fill('#login-email', 'admin@geciskontrol.com');
      await page.fill('#login-password', process.env.DEFAULT_ADMIN_PASSWORD);
      await page.click('#login-submit');
      await page.getByText('2 açık alarm var').waitFor();
      // Her senaryoda tarayıcıdaki sonuçları veya kaydedilen verileri kontrol et.
      await check('sakin', async () => {
        await page.click('#nav-residents');
        await page.click('#add-resident-btn');
        for (const [key, v] of Object.entries({
          fullName: 'Test Deneme',
          phone: '05000000000',
          tcNo: '00000000000',
          email: 'demo@example.org',
          unit: 'C-14',
          cardId: 'DEMO-999',
        }))
          await page.fill('#' + key, v);
        await page.click('#save-btn');
        await wait(row('Test Deneme'));
        await page.fill('#resident-search', 'DEMO-999');
        assert.equal(await page.locator('tbody tr').count(), 1);
        await click('Test Deneme düzenle');
        await page.fill('#unit', 'C-15');
        await page.click('#save-btn');
        await wait(row('C-15'));
        await click('Test Deneme için yüz kaydı oluştur');
        await page.waitForFunction(() =>
          Array.from(document.querySelectorAll('select')).some((s) =>
            s.selectedOptions[0]?.textContent.includes('Test Deneme'),
          ),
        );
        await page.click('#nav-residents');
        await click('Test Deneme sil');
        await page.click('#delete-confirm-btn');
        await row('Test Deneme').waitFor({ state: 'hidden' });
        assert((await User.findOne({ email: 'demo@example.org' }).select('+isDeleted')).isDeleted);
      });
      await check('kapı', async () => {
        await go('kapilar');
        await click('Yeni Kapı / Turnike');
        for (const [label, v] of [
          ['Kapı adı', 'Deneme Kapısı'],
          ['Konum', 'Blok C'],
          ['Cihaz IP / Kod', 'TEST-1'],
        ])
          await modal.getByLabel(label).fill(v);
        await modal.getByLabel('Sakin', { exact: true }).uncheck();
        await click('Kaydet', modal);
        await close();
        const r = row('Deneme Kapısı');
        await wait(r);
        const door = await Door.findOne({ name: 'Deneme Kapısı' });
        assert.deepEqual(door.allowedRoles, ['manager', 'admin']);
        await click('Acil Kilitle', r);
        await wait(r.getByText('Kilitli', { exact: true }));
        await click('Bakım', r);
        await wait(r.getByText('Bakımda', { exact: true }));
        await click('Aktif Et', r);
        await wait(r.getByText('Aktif', { exact: true }));
        await click('Deneme Kapısı düzenle');
        await modal.getByLabel('Konum').fill('Deneme alanı');
        await click('Kaydet', modal);
        await wait(row('Deneme alanı'));
        await click('Deneme Kapısı sil');
        await click('Evet, Sil');
        await r.waitFor({ state: 'hidden' });
      });
      await check('kayıt', async () => {
        await go('gecis-kayitlari');
        await click('Gör');
        await wait(modal);
        await page.click('[data-testid=modal-close]');
        await close();
        const filtered = page.waitForResponse(
          (r) => new URL(r.url()).searchParams.get('search') === 'Deniz Kaya',
        );
        await page.fill('#search', 'Deniz Kaya');
        await filtered;
        await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 1);
        assert((await row('Deniz Kaya').isVisible()) && (await page.locator('tbody tr').count()) === 1);
        await click('Temizle');
        await click('Sistem İşlem Kayıtları');
        await click('Gör');
        await wait(modal);
        await page.click('[data-testid=modal-close]');
      });
      await check('bildirim', async () => {
        await go('alarmlar');
        await page.click('#notifications-btn');
        await click('Tümünü okundu yap');
        await wait(page.getByText('Tüm bildirimler okundu'));
        assert.equal(await Alarm.countDocuments({ status: 'new' }), 1);
      });
      await check('alarm', async () => {
        await go('alarmlar');
        const a = page.locator('article[data-priority]').filter({ hasText: 'Yetkisiz kart denemesi' });
        await click('Detay', a);
        await page.click('[data-testid=modal-close]');
        const resolved = page.waitForResponse(
          (r) => r.request().method() === 'PATCH' && r.url().includes('/alarms/'),
        );
        await click('Çözüldü', a);
        await resolved;
        await page.waitForFunction(
          () => document.querySelectorAll('article[data-priority] button:disabled').length >= 2,
        );
        await a.getByText('Çözüldü', { exact: true }).first().waitFor();
        assert.equal(await Alarm.countDocuments({ status: 'resolved' }), 2);
      });
      await check('rol', async () => {
        await go('ayarlar');
        await click('Yeni Rol');
        await modal.getByLabel('Rol adı').fill('Kontrol');
        await modal.getByLabel('Açıklama').fill('Deneme');
        await modal.locator('input[type=checkbox]').first().check();
        await click('Kaydet', modal);
        await close();
        await click('Düzenle', row('Kontrol'));
        await modal.getByLabel('Açıklama').fill('Yeni açıklama');
        await click('Kaydet', modal);
        await close();
        await wait(row('Yeni açıklama'));
        await click('Sil', row('Yeni açıklama'));
        await click('Evet, Sil');
        await close();
      });
      await check('ayarlar', async () => {
        await go('ayarlar');
        await click('Sistem Ayarları');
        await page.getByLabel('Oturum zaman aşımı (dakika)').fill('17');
        await page.getByLabel('Varsayılan kapı kilit modu').selectOption({ label: 'Kilitli' });
        await click('Alarm bildirimi');
        await click('Ayarları Kaydet');
        await wait(page.getByText('Ayarlar kaydedildi.'));
        await go('ayarlar');
        await click('Sistem Ayarları');
        assert.equal(await page.getByLabel('Oturum zaman aşımı (dakika)').inputValue(), '17');
        await go('kapilar');
        await click('Yeni Kapı / Turnike');
        assert.equal(await modal.getByLabel('Durum').inputValue(), 'Kilitli');
      });
      const api = async (path, body, method = 'POST', token = data.token) => {
        const response = await fetch(url + path, {
          method,
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: body ? JSON.stringify(body) : undefined,
        });
        const result = await response.json();
        assert(response.ok, path + ' ' + response.status + ' ' + result.message);
        return result;
      };
      await check('rol atama, parola ve yetki', async () => {
        await go('ayarlar');
        await click('Panel Kullanıcıları');
        const r = row('Ayşe Demir');
        const roles = r.locator('select');
        const changed = page.waitForResponse(
          (res) => res.url().endsWith('/role') && res.status() === 200,
        );
        await roles.selectOption({ label: 'Güvenlik Görevlisi' });
        await changed;
        await click('Şifreyi Yenile', r);
        const password = crypto.randomUUID();
        await modal.getByLabel('Yeni şifre').fill(password);
        await click('Şifreyi Kaydet', modal);
        await close();
        const login = await api('/auth/login', { email: 'ayse.demir@gks.com', password });
        assert.equal(login.data.user.role.name, 'Güvenlik Görevlisi');
        const restricted = await fetch(url + '/users', {
          headers: { authorization: 'Bearer ' + login.data.token },
        });
        assert.equal(restricted.status, 403);
        assert.equal(login.data.user.alarmNotifications, false);
        assert.equal(await page.locator('#notifications-btn').count(), 0);
      });
      await check('geçiş kontrolü', async () => {
        const info = { name: 'Deneme 2', code: 'TK2', doorType: 'door', allowedRoles: ['manager'] };
        const door = (await api('/doors', info)).data;
        assert.equal(door.status, 'locked');
        const request = { doorId: door._id, cardId: users[0].cardId, accessMethod: 'card' };
        await api('/doors/' + door._id, { status: 'active' }, 'PUT');
        assert.equal((await api('/access-control/check', request)).accessGranted, false);
        await api('/doors/' + door._id, { allowedRoles: ['resident'] }, 'PUT');
        assert.equal((await api('/access-control/check', request)).accessGranted, true);
        await api('/doors/' + door._id, { status: 'maintenance' }, 'PUT');
        assert.equal((await api('/access-control/check', request)).accessGranted, false);
      });
      await check('örnek yüz şablonları', async () => {
        for (const [path, id, verify] of [
          ['/auth/', data.user.id, '/auth/face-login'],
          ['/access-control/', users[1]._id, '/access-control/face-recognize'],
        ]) {
          const target = path + 'face-enroll/' + id;
          const descriptor = Array.from({ length: 128 }, (_, i) => Math.sin(i) * 0.1);
          for (let i = 1; i <= 3; i++) {
            const e = await api(target, { descriptor });
            assert.equal(e.data.sampleCount, i);
            assert.equal(e.data.ready, i === 3);
          }
          const test = await api(verify, { descriptor });
          assert(test.matched || test.data.token);
          await api(target, null, 'DELETE');
          assert.equal((await api(path + 'face-enrollments', null, 'GET')).data.length, 0);
        }
      });
      await check('arşiv ve tarih filtresi', async () => {
        const old = await Log.create({
          user: users[0]._id,
          door: doors[0]._id,
          accessMethod: 'card',
          accessStatus: 'granted',
          accessTime: ago(190 * 24 * 60),
        });
        const logs = (await api('/access-logs', null, 'GET')).data;
        assert(!logs.some((log) => log._id === old.id));
        assert(await Log.exists({ _id: old._id }));
        const doorsByName = (
          await api('/access-logs?doorName=' + encodeURIComponent('A Blok'), null, 'GET')
        ).data;
        assert(doorsByName.length > 0 && doorsByName.every((log) => log.door.name === 'A Blok'));
      });
      await check('mobil', async () => {
        await page.setViewportSize({ width: 360, height: 740 });
        await go('gecis-kayitlari');
        await click('Filtreleri göster');
        const filtered = page.waitForResponse(
          (r) => new URL(r.url()).searchParams.get('accessMethod') === 'card',
        );
        await page.getByRole('combobox', { name: /yöntem/i }).selectOption({ label: 'Kart' });
        await filtered;
        await click('Temizle');
        await page.click('#sidebar-toggle');
        await page.click('#nav-dashboard');
        await wait(page.locator('#total-residents'));
      });
      await check('profil', async () => {
        await go('dashboard');
        await click('Profil modalını aç');
        await click('Çıkış Yap');
        await wait(page.locator('#login-submit'));
      });
      assert.deepEqual(errors, []);
    } finally {
      await browser?.close();
      await ui.close();
    }
  } finally {
    server.close();
    await mongoose.disconnect();
    await db.stop();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
