# Geçiş Kontrol Sistemi

**Geliştirenler — [Esra](https://github.com/esra03-1) ve [Eda](https://github.com/gedag)**

Site sakinlerini, kapıları, geçiş kayıtlarını ve alarmları yönetmek için geliştirilen staj projesi. React 19 ve Vite ile hazırlanan arayüz, Express 5 API üzerinden MongoDB ile çalışır. Paneldeki sayfalar kullanıcının rolüne göre açılır.

**[Canlı uygulamayı aç](https://gecis-kontrol-frontend.vercel.app/login)** · [API sağlık kontrolü](https://gecis-kontrol-backend.vercel.app/api/health)

Panele giriş için yetkili bir hesap gerekir. Hesabınız yoksa aşağıdaki ekran görüntülerinden uygulamayı inceleyebilirsiniz.

[Yerel kurulum](#yerel-kurulum) · [Kamera özellikleri](#kamera-özellikleri) · [Yönetim paneli API belgesi](docs/api.md)

## Ekran görüntüleri

Görsellerde örnek hesaplar ve geçiş kayıtları kullanıldı. Diğer ekranları incelemek için ana panelin altındaki başlıkları açabilirsiniz.

### Ana panel

Günlük özette kayıtlı sakin sayısını, aktif kapıları, gün içindeki geçişleri ve açık alarmları görebilirsiniz. Bu örnekte iki alarm açık. **Alarmları incele** düğmesiyle ilgili kayıtlara ulaşabilir, **Yenile** ile son durumu kontrol edebilirsiniz.

![İki açık alarmı, son altı geçişi ve kapı durumlarını gösteren ana panel](docs/ana-panel.png)

<details>
<summary><strong>Panele giriş · Şifre ve yüz tanıma</strong></summary>

### Şifreyle giriş

E-posta adresiniz ve şifrenizle oturum açabilirsiniz. **Bu cihazda beni hatırla** seçeneğini yalnızca size ait cihazlarda kullanın.

![E-posta, şifre ve oturumu hatırlama seçeneğini içeren giriş formu](docs/giris.png)

### Yüzle giriş

Panel hesabınız için yüz kaydı oluşturulduysa **Yüz tanıma** sekmesinden kamerayı açabilirsiniz. Görsel, kamera izni verilmeden önceki ekranı gösteriyor.

![Kamerayı açma düğmesi ve görüntü önizleme alanı](docs/yuzle-giris.png)

</details>

<details>
<summary><strong>Site sakinleri · Arama, filtreleme ve yeni kayıt</strong></summary>

### Site sakinleri

Bir sakini ad, kimlik numarası veya telefon numarasıyla arayabilirsiniz. **Aktif** ve **Pasif** filtreleriyle listeyi daraltabilir, ilgili satırdan kişinin bilgilerini düzenleyebilirsiniz.

![Sekiz örnek sakin, daire bilgileri ve kayıt durumları](docs/site-sakinleri.png)

### Yeni sakin ekleme

**Yeni Sakin Ekle** formunda kimlik ve iletişim bilgilerini girin. Rol, kart ve daire bilgilerini kontrol edip kayıt durumunu seçtikten sonra **Kaydet** düğmesine basın.

![Yeni sakinin kişisel bilgileri, rolü, kartı ve dairesi için kayıt formu](docs/sakin-ekle.png)

</details>

<details>
<summary><strong>Kapılar, turnikeler ve yüz kaydı</strong></summary>

### Kapı ve turnikeler

Geçiş noktalarını türüne veya durumuna göre filtreleyebilirsiniz. Örneğin **Bakımda** filtresi, bu listede yalnızca Bahçe Kapısı’nı gösterir.

![Beş aktif geçiş noktası ve bakımda olan Bahçe Kapısı](docs/kapilar.png)

### Yüz kaydı

Önce kaydın fiziksel kapı geçişinde mi yoksa yönetim paneline girişte mi kullanılacağını seçin. Ardından kullanıcıyı seçip kamerayı açın. Kayıt ilerlemesini sağdaki bölümden takip edebilirsiniz.

![Kamera kapalıyken yüz kaydının kullanım amacı, kullanıcı seçimi ve kayıt ilerlemesi](docs/yuz-tanima.png)

</details>

<details>
<summary><strong>Geçiş kayıtları, sistem işlemleri ve alarmlar</strong></summary>

### Geçiş kayıtları

Kapı, sonuç, geçiş yöntemi ve tarih aralığına göre arama yapabilirsiniz. Örnekte sekiz denemenin altısı başarılı, ikisi reddedilmiş. İlgili satırdan geçişin ayrıntılarını açabilirsiniz.

![Geçiş zamanı, kapı, yöntem ve sonuç bilgileriyle filtrelenebilir kayıt listesi](docs/gecis-kayitlari.png)

### Sistem işlem kayıtları

Panelde kimin, hangi işlemi, ne zaman yaptığını inceleyebilirsiniz. Örneğin işlem türünü **Oturum**, sonucu **Başarısız** seçerek başarısız giriş denemelerini bulabilirsiniz.

![Kullanıcı, işlem türü, tarih ve sonuç filtreleriyle oturum kayıtları](docs/sistem-islemleri.png)

### Alarmlar

Alarmları öncelik, durum ve kapıya göre süzebilirsiniz. Bir alarmın ayrıntılarını açıp incelemeye alabilir veya sorun giderildiğinde çözüldü olarak işaretleyebilirsiniz.

![Yeni, incelenen ve çözülen üç örnek alarm](docs/alarmlar.png)

</details>

<details>
<summary><strong>Roller, panel kullanıcıları ve sistem ayarları</strong></summary>

### Roller ve yetkiler

Yetki tablosunda her sütun bir rolü, her satır bir işlemi gösterir. Onay işaretlerine bakarak hangi rollerin sakin ekleyebildiğini veya alarm çözebildiğini karşılaştırabilirsiniz.

![Dört rolün görüntüleme ve yönetim izinlerini karşılaştıran yetki tablosu](docs/roller.png)

### Panel kullanıcıları

Yönetim paneline erişen hesapların durumunu ve rolünü görebilirsiniz. Yetkiniz varsa ilgili satırdan kullanıcının rolünü değiştirebilir veya şifresini yenileyebilirsiniz.

![Panel hesaplarının durumları, rol seçimi ve şifre yenileme seçenekleri](docs/panel-kullanicilari.png)

### Sistem ayarları

Oturum süresi yeni girişler için geçerlidir. Kayıtların panelde kaç gün gösterileceğini ayarlayabilirsiniz. Bu tercih veritabanındaki kayıtları silmez. Varsayılan kapı kilit modunu ve alarm bildirimlerini seçtikten sonra **Ayarları Kaydet** düğmesine basın.

![Oturum süresi, kapı kilit modu, kayıtları gösterme süresi ve alarm bildirimleri](docs/sistem-ayarlari.png)

</details>

<details>
<summary><strong>Mobil görünüm ve koyu tema</strong></summary>

Telefonda özet kartları iki sütuna yerleşir. Sol üstteki düğme menüyü açar. Sağ üstteki güneş simgesiyle açık temaya dönebilirsiniz. Sakinler, kapılar ve geçiş kayıtları telefonda kartlar halinde görünür. **Filtreleri göster** düğmesiyle aramayı daraltabilirsiniz.

<img src="docs/mobil.png" width="320" alt="Koyu temada mobil ana panel ve iki sütunlu özet kartları">

</details>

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

Backend birim testleri harici veritabanı veya kamera gerektirmez.

### Tarayıcı ve API testi

Yukarıdaki derleme tamamlandıktan sonra Chrome yüklü bir bilgisayarda 5173 portunu boş bırakın. Aşağıdaki komutlar geçici bir MongoDB sunucusu ve örnek hesaplar kullanarak paneli sınar. Test, projedeki .env dosyasına veya mevcut veritabanına ihtiyaç duymaz.

~~~powershell
npm ci --prefix tests
npm test --prefix tests
~~~

İlk çalıştırmada test aracı MongoDB sunucusunu indirir. Yerel bir kopya kullanmak için MONGOMS_SYSTEM_BINARY ortam değişkenine mongod dosyasının tam yolunu verin. Yüz kaydı ve eşleştirme işlemlerinde yapay sayısal örnekler kullanılır. Test kamera açmaz veya fiziksel bir kapıyı çalıştırmaz.
