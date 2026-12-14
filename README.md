# Geçiş Kontrol Sistemi

**Geliştirenler — [Esra](https://github.com/esra03-1) ve [Eda](https://github.com/gedag)**

Site sakinlerini, kapıları, geçiş kayıtlarını ve alarmları yönetmek için geliştirilen staj projesi. React 19 ve Vite ile hazırlanan arayüz, Express 5 API üzerinden MongoDB ile çalışır. Paneldeki sayfalar kullanıcının rolüne göre açılır.

![Giriş ekranı](docs/giris.png)

[Yönetim paneli API belgesi](docs/api.md)

## Yerel kurulum

Node.js 24, npm ve çalışan bir MongoDB sunucusu gerekir. İlk kurulumda boş bir geliştirme veritabanı kullanın.

1. Proje kökünde bağımlılıkları kurun ve ayar dosyasını oluşturun.

   ~~~powershell
   npm ci --prefix backend
   npm ci --prefix frontend
   Copy-Item backend/.env.example backend/.env
   ~~~

2. `backend/.env` içinde MongoDB adresini kontrol edin. AUTH_SECRET ve dört DEFAULT_*_PASSWORD alanının her birine farklı bir rastgele değer yazın. Her alan için aşağıdaki komutu ayrı çalıştırabilirsiniz.

   ~~~powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ~~~

3. İki ayrı terminalde proje kökünden sunucuları başlatın.

   ~~~powershell
   npm start --prefix backend
   ~~~

   ~~~powershell
   npm run dev --prefix frontend
   ~~~

4. [Paneli açın](http://localhost:5173). İlk girişte yönetici e-postası olarak **admin@geciskontrol.com** ve belirlediğiniz DEFAULT_ADMIN_PASSWORD değerini kullanın. İlk oturum açma isteği örnek roller ve hesaplar oluşturur. Ortam değişkenlerini sonradan değiştirmek kayıtlı hesapların parolalarını değiştirmez.

Yerel arayüz /api isteklerini 5000 portuna yönlendirir. Ayrı sunucularda frontend için VITE_API_URL değerini /api ile biten API adresi, backend için CLIENT_ORIGIN değerini arayüzün kaynağı olarak ayarlayın.

## Kamera özellikleri

Yüz tanıma kullanacaksanız geliştirme sunucusunu başlatmadan veya derlemeden önce aşağıdaki komutu çalıştırın. Model dosyaları [face-api.js](https://github.com/justadudewhohacks/face-api.js/tree/master/weights) deposundan frontend/public/models dizinine indirilir.

~~~powershell
npm run models --prefix frontend
~~~

Kamera için localhost veya HTTPS ve tarayıcı izni gerekir. Yüzle giriş için önce yetkili bir hesapla panel kullanıcısının yüz kaydını oluşturun. Python görüntü işleme araçları için backend/face-recognition içinde sanal ortam oluşturabilirsiniz.

~~~powershell
python -m venv backend/face-recognition/.venv
backend/face-recognition/.venv/Scripts/python.exe -m pip install -r backend/face-recognition/requirements.txt
~~~

Bu proje bir eğitim prototipidir. Denemelerde örnek veriler kullanın. Gerçek tesislerde kullanmadan önce kimlik doğrulama ve biyometrik veri işleme süreçlerini ayrıca değerlendirin. Ortam dosyalarını, yüz kayıtlarını ve veritabanı yedeklerini depoya eklemeyin.

## Kontroller

~~~powershell
npm test --prefix backend
npm run lint --prefix frontend
npm run build --prefix frontend
~~~

API testleri veritabanı işlemlerini taklit eder. Canlı MongoDB bağlantısı veya kamera gerektirmez.
