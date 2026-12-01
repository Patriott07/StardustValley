# Materi Level Design — Knowledge Base untuk Agent

> **Tujuan dokumen:** ringkasan lengkap materi kuliah Level Design (slide minggu 3, 4, 5, 7, 9, 10, 11, 12) ditambah bacaan tambahan tentang *Lock-and-Key Mechanisms*, disusun agar agent dapat memahami konsep, istilah, hubungan antar konsep, dan cara menerapkannya.
>
> **Sumber:**
> 1. Slide infografis minggu 3, 4, 5 (materi tambahan, dari file gambar W3/W4/W5) dan minggu 7, 9, 10, 11, 12 (minggu 1, 2, 6, 8 tidak tersedia).
> 2. Bacaan tambahan: bab tentang lock-and-key, mapping mission ke game space, ability sebagai key, dan Machinations (teks + Figure 11.1, 11.2, 11.4, 11.5, 11.6; Figure 11.3 tidak disertakan; bagian Machinations terpotong).
>
> **Bahasa:** Indonesia, istilah teknis tetap dalam bahasa Inggris.

---

## 0. Peta Besar (baca ini dulu)

Minggu 3–5 membekali **toolkit perancangan ruang** (apa yang pemain lihat, temukan, rasakan). Minggu 7–12 membangun **satu pipeline perancangan level** di atasnya:

```
[Finger/Weenie/Verticality → Prospect/Refuge → Evocative & Reward Space]  (toolkit ruang, mg 3–5)
   ↓
Toy → Mission → Game Space → Skill Atom → Lock-and-Key → Ability/Gating → Pacing → Beat Chart
         └──────────────── Playtest → Iterasi di setiap tahap ────────────────┘
```

| Minggu | Topik utama | Pertanyaan kunci |
|---|---|---|
| 3 | Finger, Weenie, Verticality | Bagaimana menjaga rasa penasaran dan menghargai eksplorasi? |
| 4 | Prospect & Refuge | Bagaimana mengatur ritme antara melihat, terpapar, dan terlindung? |
| 5 | Evocative, Embedded, Reward Space | Bagaimana ruang memberi makna dan payoff? |
| 7 | Toy → Playground; Mission vs Game Space | Bagaimana mekanik menjadi pengalaman terstruktur? |
| 9 | Skill Atom; tutorial lewat ruang | Bagaimana pemain *belajar* skill lewat level? |
| 10 | Lock-and-Key | Bagaimana mengatur syarat dan urutan progres? |
| 11 | Ability as Key, Gating, Pacing | Bagaimana progres, akses, dan ritme dirancang sebagai satu sistem? |
| 12 | Beat Chart | Bagaimana ritme level dirancang dan didiagnosis *sebelum* dibangun? |

**Alat yang disebut di materi:** *Tools* kelas (mg 5: "pakai yang bisa dibuat dengan tools kalian"), Excalidraw (menggambar denah ruang), Construct (membangun/prototipe), Machinations (memodelkan state/prerequisite/logika, bukan denah fisik).

---

## 1. Minggu 3 — Finger, Weenie, Verticality (Anti-Bosan)

> Tema: menjaga **rasa penasaran** pemain dan menghargai eksplorasi. Istilah *Finger* dan *Weenie* dikaitkan dengan **Scott Rogers**; *weenie* berasal dari **Disneyland**. Di mind map kelas: **Anti-bosan → finger, weenie, verticality**.

### 1.1 Finger + Reward
- **Finger** = cabang kecil dari jalur utama (jalur utama: Start → Goal; finger menyimpang dari tengah jalur).
- **Aturan emas Rogers: tiap finger WAJIB punya reward di ujungnya**, meski hanya tempat sampah kecil.
- **Kontrak dengan pemain:**
  - Ada temuan → eksplorasi terasa layak.
  - Ujung kosong → **kepercayaan rusak**; sekali kosong, pemain berhenti percaya untuk menyimpang lagi.
- **Cek island (dari minggu 2):** apakah island terasa seperti alley? Apakah ada arah lain yang terlihat tetapi tanpa reward? Itu bisa membuat pemain enggan memilihnya.
- Rangkuman: *Setiap penyimpangan perlu temuan — sekecil apa pun, jangan biarkan ujungnya kosong.*

### 1.2 Weenie + Sightline
- **Weenie** = landmark yang menarik pemain **dari jauh**. **Sightline** (garis pandang) = garis lihat pemain ke weenie.
- Alur: **Terlihat → Penasaran → Mendekat.**
- **Arah tanpa perintah:** tanpa panah atau teks "pergi ke sini"; pemain **merasa memilih sendiri**; desainer memancing arah lewat landmark.
- **Cek level:** ada sesuatu yang terlihat dari jauh dan membuat pemain penasaran? Kalau belum, **tambahkan landmark di ujung garis pandang yang panjang.**
- Catatan slide: garis putus-putus di ilustrasi = anotasi diagram, **bukan** penunjuk di dalam game.
- Rangkuman: *Tarik rasa penasaran dari jauh — biarkan pemain merasa memilih arahnya sendiri.*

### 1.3 Verticality
| | **Datar terus** | **Naik-turun** |
|---|---|---|
| Visual | Ketinggian kurang bervariasi | Tinggi-rendah memberi variasi |
| Pandangan | Sudut lihat cenderung sama | Posisi tinggi membuka sightline |
| Gameplay | Pola gerak bisa berulang | Naik-turun bisa mengubah tantangan |
| Kesimpulan | **Berisiko terasa monoton** (tetap bisa menarik jika ada variasi lain) | **Membuka peluang baru**: atas = lihat weenie, bawah = temukan finger |

- Rangkuman: *Ubah ketinggian untuk mengubah apa yang pemain lihat, temukan, dan lakukan.*

### 1.4 Bentuknya Bisa Macam-Macam
Reward, weenie, dan verticality **tidak harus besar atau ekstrem**.
| Elemen | Pertanyaan | Jawaban slide |
|---|---|---|
| **Reward** | Harus item? | Bukan besarnya — yang penting ada temuan. Contoh: koin, checkpoint, pemandangan, teks kecil, visual lucu |
| **Weenie** | Harus menara? | Yang penting **menonjol dari sekitarnya**: lewat **bentuk, cahaya, warna, suara** (petunjuk audio) |
| **Verticality** | Harus ekstrem? | Sedikit naik-turun juga sudah memberi variasi |

Rangkuman: *Kecil pun berarti — beri temuan, tarik perhatian, dan variasikan ketinggian.*

### 1.5 Prinsip Rancang Minggu 3
1. **Finger wajib berujung reward** — sekali kosong, pemain berhenti percaya untuk menyimpang.
2. **Weenie memancing pilihan** — taruh weenie yang kelihatan dari jauh agar pemain berjalan ke sana karena **pilihan sendiri**.
3. **Naik-turun membuka sudut** — jangan biarkan level datar terus; naik-turun menambah variasi visual dan membuka sudut pandang baru.

**Kalimat kunci:** *Hargai eksplorasi, pancing rasa penasaran, dan buka sudut pandang baru.*

---

## 2. Minggu 4 — Prospect and Refuge

> Tema: mengatur **ritme antara melihat, terpapar, dan terlindung**. Dari slide: minggu ini dilanjutkan dengan **praktikum 3D**.

### 2.1 Prospect: Lihat Lebih Jauh
- **Prospect** = ruang terbuka yang memberi **informasi sebelum bertindak**.
- Alur: **Pandangan luas → Informasi → Keputusan.**
- Yang bisa dilakukan pemain dengan prospect: **orientasi**, **membaca ancaman**, **merencanakan rute**, **melihat weenie**. (Ilustrasi slide: dari satu titik pandang pemain melihat weenie, ancaman, dan pilihan rute.)
- **Prospect ≠ selalu tinggi:** bisa dari ketinggian *maupun* dari permukaan; **kuncinya adalah jangkauan pandang**.
- Rasa yang mungkin muncul: **leluasa, siap, punya kendali.**
- Rangkuman: *Prospect memberi informasi — informasi memberi kendali.*

### 2.2 Refuge: Terlindung Tanpa Buta
- **Refuge** = perlindungan yang **mengurangi paparan** — **bukan menutup semua pandangan**.
- **Unsur pelindung:** ruang memberi halangan dari depan, samping, dan atas; dinding/cover mengurangi risiko serangan langsung; objek dan elevasi menambah perlindungan.
- **Tiga ciri refuge yang baik:** *paparan terbatas* (hanya sebagian tubuh terekspos), *pandangan keluar* (celah/bukaan memberi informasi area luar), *jalur keluar* (selalu ada opsi berpindah atau mundur).
- Alur: **Cover/Enclosure → Paparan berkurang → Ruang untuk mengamati.**
- **Tiga catatan:**
  - **Ada perlindungan** — dinding, atap, cover, atau batas visual.
  - **Tidak harus tertutup** — celah pandang tetap tersedia.
  - **Bukan jaminan aman** — musuh, suara, dan aturan game ikut menentukan.
- **Perbandingan:** *Terbuka penuh* = informasi luas, paparan tinggi. *Refuge dengan celah* = paparan rendah, masih bisa mengamati.
- Rangkuman: *Ruang menawarkan perlindungan — sistem game menentukan rasa aman.*

### 2.3 Prospect + Refuge
| Mode | Ciri |
|---|---|
| **1. Prospect** | Terbuka & luas; melihat jauh ke depan |
| **2. Refuge** | Tertutup sebagian; mengurangi paparan & risiko |
| **3. Kombinasi** | **"Melihat tanpa terlalu terlihat"**: perlindungan dengan bukaan terarah; mengamati & siap mengambil keputusan |

- Alur belajar: **Membaca ruang → Mengurangi paparan → Mengamati dengan perlindungan.**
- **Nyambung ke minggu 3:** *verticality* → membuka prospect; *sightline* → memperlihatkan weenie; *enclosure* → membentuk refuge.
- **Kenapa praktikum 3D?** Skala, tinggi, dan sempit **terasa langsung dari mata pemain**.
- **Bukan resep mutlak:** pilih komposisi sesuai **gameplay dan emosi** yang dituju.

### 2.4 Prinsip Rancang Minggu 4
1. **Beri prospect** — buka pandangan agar pemain bisa membaca ruang. Posisi tinggi membantu, tetapi tidak wajib.
2. **Beri refuge** — kurangi paparan dan sediakan perlindungan. Bentuk ruang tidak otomatis menjamin aman.
3. **Kombinasikan dengan tujuan** — prospect dan refuge bisa bergantian atau menyatu; pilih sesuai gameplay dan emosi yang dituju.

**Kalimat kunci:** *Buka pandangan — kurangi paparan — atur ritme ruang.*

---

## 3. Minggu 5 — Evocative Space, Embedded Narrative, Reward Space

> Tema: memberi **makna dan payoff melalui ruang**.

### 3.1 Evocative ≠ Embedded
| | **Evocative Space** | **Embedded Narrative** |
|---|---|---|
| Alur | Ruang → memori genre → ekspektasi | Detail → jejak kejadian → rekonstruksi |
| Pertanyaan | *Apa yang sudah pemain kenal?* | *Apa yang terjadi di sini?* |
| Cara kerja | Membangkitkan asosiasi yang sudah ada; genre dan dunia terasa familiar | Informasi **ditanam dalam objek dan susunan**; pemain **menyusun sendiri** kejadian masa lalu |
| Contoh slide | Kota western dengan saloon (langsung "terasa" genre western) | Ruangan dengan kursi terbalik, jejak sepatu, noda darah, kertas berserakan |
| Inti | **Mengaktifkan ingatan** | **Menanam bukti** |

- Terkait prinsip **Show, don't tell**: ruang memberi petunjuk tanpa menjelaskan semuanya.
- Rangkuman: *Evocative memanggil memori — embedded menanam jejak.*

### 3.2 Ruang sebagai Reward
- *Hadiah tidak selalu berbentuk item.*
- Alur: **Usaha → Antisipasi → Payoff spasial.**
  - Usaha: **sempit + gelap + sulit**.
  - Antisipasi: **reveal** (celah/bukaan yang mulai memperlihatkan luar).
  - Payoff spasial: **luas + terang + tenang**.
- **Kenapa terasa spesial?** **Kontras, usaha, antisipasi.** Rasa hadiah lahir dari hubungan antara **perjalanan** dan **kedatangan**.
- **Bentuk payoff spasial:** vista, ruang meditatif, akses baru, shortcut, reveal naratif.
- **Bukan cuma terang & luas:** makna, kelangkaan, dan konteks ikut membentuk reward.
- Rangkuman: *Ruang menjadi hadiah ketika kedatangannya terasa berarti.*

### 3.3 Cerita + Reward dalam Satu Ruang
Satu penemuan, **beberapa lapisan payoff**. Contoh slide (jalur utama Start → Goal dengan satu finger turun ke ruang bawah):
1. **Evocative** — memanggil ingatan tentang dunia lama (spanduk, relief, pilar).
2. **Embedded** — menanam bukti kejadian masa lalu (jejak kaki, buku, mahkota, peti rusak).
3. **Spatial reward** — pemandangan menjadi payoff (bukaan besar ke vista).

- Alur pemain: **Menyimpang → Menemukan cerita → Menerima payoff spasial.**
- **Nyambung ke minggu sebelumnya:** *Finger* → alasan untuk menyimpang; *Prospect* → vista sebagai reward; *Refuge* → tempat aman untuk berhenti dan membaca.
- **Satu ruang, tiga pertanyaan:** Apa yang dikenali? Apa yang terjadi? Apa yang didapat pemain?
- Rangkuman: *Ruang terbaik bisa memberi makna sekaligus payoff.*

### 3.4 Prinsip Rancang Minggu 5
1. **Bedakan evocative & embedded** — evocative memanggil memori/genre; embedded menanam jejak kejadian.
2. **Jadikan ruang sebagai reward** — vista, ketenangan, akses, atau cerita bisa menjadi payoff; hadiah tidak harus berupa item.
3. **Bangun kontras & konteks** — perjalanan membuat kedatangan terasa berarti (**usaha → antisipasi → kedatangan**); kontras memperkuat, tetapi **bukan satu-satunya unsur**.

**Kalimat kunci:** *Bangun makna — beri payoff — buat kedatangan terasa.*

### 3.5 Cerita & Kejutan dalam Ruang
- **Evocative space tidak harus sedih / tragedi.** Contoh slide: pesta baru selesai (ceria), jejak anak bermain (ceria), pekerjaan belum selesai (netral). **Yang penting: ada cerita yang bisa disimpulkan.**
- **Reward space tidak harus di akhir.** Bisa berupa **kejutan di awal**, **jeda di tengah**, atau **cabang samping** (finger, materi minggu 3). **Yang penting: kontrasnya terasa saat ditemukan.**
- Rangkuman: *Bangun cerita lewat jejak — hadirkan kejutan lewat kontras.*

### 3.6 Kontras Sederhana, Titik Spesial
- **Tidak perlu grafis canggih**, dan **tidak semua ruang harus istimewa.**
- **Kontras bisa dari hal sederhana:** ukuran ruang (sempit → luas), kepadatan objek (padat → lega), warna dasar (mis. biru → oranye). Slide menyarankan: *pakai yang bisa dibuat dengan tools kalian.*
- **Pilih beberapa titik strategis:**
  - **Semua spesial** → terus menonjol → **melelahkan**.
  - **Titik terpilih** (ruang biasa + beberapa evocative/reward) → ada jeda → **yang spesial lebih terasa**.
- Rangkuman: *Kontras lahir dari perbedaan — ruang biasa membuat titik spesial lebih terasa.*

---

## 3A. Sintesis Lintas Minggu 3–5 → Minggu 7–12 *(sintesis penyusun, bukan kutipan slide)*

| Konsep awal (mg 3–5) | Terhubung ke | Hubungannya |
|---|---|---|
| **Finger + reward** | Lock-and-key; Pacing | Finger yang berakhir reward = penyimpangan bermakna; reward di finger bisa jadi "bonus task" untuk pemain eksplorasi (lihat 7.4) |
| **Weenie + sightline** | Lock-first (mg 10) | Lock yang terlihat dari jauh bekerja seperti weenie: memancing penasaran sebelum solusi ditemukan |
| **Verticality** | Re-traversal, ability gating | Ledge tinggi yang terlihat tetapi belum terjangkau adalah tease gate untuk ability (double jump) |
| **Prospect / Refuge** | Beat chart, pacing | Prospect = beat orientasi/pembacaan ruang; refuge = beat recovery/jeda |
| **Ruang sebagai reward** | Pacing, delayed payoff | Usaha → antisipasi → payoff mirip pola tekan → lepaskan; payoff ruang adalah reward yang boleh ditunda |
| **Kontras & titik strategis** | Diagnosis pola beat chart | "Semua spesial" ≈ pola *tinggi tanpa recovery* / *reward menumpuk*; "ruang biasa" = lembah yang membuat puncak bermakna |

---

## 4. Minggu 7 — Dari Toy ke Playground

### 4.1 Toy vs Playground
- **Toy** (semester 2): mekanik sudah bekerja, kontrol terasa enak, bebas dimainkan. Tetapi **belum ada pengalaman yang terarah**.
- **Playground** (semester 3): toy yang sama diorganisasi menjadi **level terstruktur** dengan arah, tantangan, dan ritme.
- **Rumus:** `Tujuan + Tantangan + Susunan Ruang = Level terstruktur`
- Prinsip: level design **tidak harus membuat toy baru**; level **mengorganisasi toy menjadi pengalaman**. Toy yang sama bisa menghasilkan pengalaman berbeda.

### 4.2 Mission ≠ Game Space
| | **Mission** | **Game Space** |
|---|---|---|
| Sifat | Abstrak | Konkret |
| Isi | Logika tugas: urutan, syarat, ketergantungan | Hubungan lokasi: ruang, koneksi, jarak |
| Pertanyaan | Apa yang harus dilakukan pemain, dalam urutan apa? | Di mana tugas terjadi, dan bagaimana pemain bergerak ke sana? |
| Digambar dengan | Flowchart / node graph | Excalidraw (denah) |
| Dibangun di | — | Construct |

- Contoh mission: Mulai → Ambil kunci → Buka pintu → Kalahkan musuh → Selesai.
- **Dipisah saat merancang, dipetakan saat membangun.**
- Jika memakai Machinations: untuk sketsa **logika**, bukan denah fisik.
- Rangkuman: *Mission menjaga logika. Game space membentuk pengalaman.*

### 4.3 Satu Mission, Tiga Game Space
Mission tetap (Mulai → Ambil kunci → Buka pintu → Kalahkan musuh → Selesai), topologi berbeda:

| Versi | Karakter | Efek |
|---|---|---|
| **Alley** (gang linear) | Fokus, urutan terkontrol, tegang | Desainer mengatur kapan setiap momen terjadi |
| **Island** (pulau terbuka) | Eksplorasi, pilihan rute, agency | Pemain memilih jalan menuju tugas berikutnya |
| **Kombinasi** | Ritme, variasi, kontrol selektif | Ruang bebas dan terarah dipakai bergantian |

**Rumus:** Mission sama + topologi berbeda = pacing, navigasi, dan rasa berbeda.
**Teknik:** ubah game space untuk menguji pengalaman tanpa mengubah logika mission.

### 4.4 Prinsip Rancang Minggu 7
1. **Organisasi toy menjadi playground** — pastikan interaksi sudah menyenangkan; level menambah tujuan, tantangan, susunan ruang.
2. **Pisahkan mission dan game space** — mission = logika & ketergantungan; game space = lokasi, koneksi, pergerakan.
3. **Iterasi ruang, bukan hanya tugas** — coba beberapa topologi (gang, pulau, kombinasi) untuk mission yang sama; bandingkan pacing, navigasi, agency, rasa.

---

## 5. Minggu 9 — Skill Atom

### 5.1 Definisi
**Skill Atom** = siklus terkecil ketika pemain mempelajari sebuah keterampilan. Berbentuk **loop belajar**, bukan sekadar urutan.

| # | Tahap | Pemilik | Pertanyaan |
|---|---|---|---|
| 1 | **Action** | Pemain (eksekusi) | Apa yang dicoba pemain? |
| 2 | **Simulation** | Sistem game (proses) | Apa yang dihitung sistem? (aturan diproses, state berubah) |
| 3 | **Feedback** | Game → pemain (informasi) | Apa yang dilihat, didengar, dirasakan? |
| 4 | **Modeling** | Pemain (pemahaman) | Pola apa yang kini dipahami? |

- Inti: **Aksi → Hasil → Bukti → Pemahaman**. Mental model mengarahkan action berikutnya.
- Berhasil → rasa progres. Gagal → revisi dugaan.

### 5.2 Contoh: menghadapi musuh pertama
- **Action:** bergerak/melompat ke arah musuh (musuh = konteks; gerak & lompat = action).
- **Simulation:** sistem mengevaluasi collision → kena dari atas = musuh kalah; kena dari samping = pemain terkena damage.
- **Feedback:** animasi, suara, perubahan state yang **jelas terlihat dan terdengar**.
- **Modeling:** pemain menyimpulkan "dari atas = aman, dari samping = bahaya", lalu **coba lagi untuk menguji model**.
- Rangkuman: *Level menyediakan situasi. Feedback memberi bukti. Pemain menemukan polanya.*

### 5.3 Ajarkan Lewat Ruang (tutorial implisit)
- **Teks saja:** baca → ingat? (lemah). **Ruang + feedback:** coba → lihat hasil → paham (kuat). Pemain *mengalami* aturan, bukan hanya membacanya.
- Urutan 4 langkah, tuntutan naik setelah pemahaman tumbuh:

| Langkah | Isi | Catatan |
|---|---|---|
| 1. **Perkenalkan** | Terkontrol, jelas, biaya gagal rendah | Kurangi distraksi; **jangan hilangkan semua konsekuensi** |
| 2. **Ulangi** | Aturan sama, konteks sedikit berbeda | Beri kesempatan menguji mental model |
| 3. **Variasikan** | Ubah jarak / tinggi / timing | **Ubah satu parameter pada satu waktu** |
| 4. **Gabungkan** | Skill lama + skill baru | Uji penerapan, bukan tebakan |

### 5.4 Prinsip Rancang Minggu 9
1. Bangun loop skill atom yang lengkap (Action → Simulation → Feedback → Modeling); pastikan sebab-akibat terlihat.
2. Perkenalkan dalam situasi terkontrol; encounter pertama jelas, minim distraksi, biaya gagal rendah (bukan tanpa konsekuensi).
3. Ulangi, variasikan, lalu gabungkan; naikkan tuntutan setelah pola dipahami.

**Kalimat kunci:** *Mission menentukan apa yang dipelajari → game space mengatur bagaimana pemain mengalaminya.*

---

## 6. Minggu 10 — Lock-and-Key

### 6.1 Definisi
**Lock + Key + Mapping yang terbaca = Gate yang bermakna.** Tidak harus pintu dan kunci literal.

| **Lock** (kondisi yang menghalangi progres) | **Key** (kemampuan/state yang memenuhi syarat) |
|---|---|
| Pintu terkunci | Item kunci |
| Jurang terlalu jauh | Dash / double jump |
| Musuh / ancaman kuat | Senjata / penguasaan skill |
| Panel dengan kode | Informasi |
| Penjaga / izin akses | Relasi / izin dari NPC |

- **Relasi tidak selalu 1:1:** 1 lock ↔ 1 key; banyak lock ↔ 1 key; 1 lock ↔ beberapa key.
- **Hard gate:** mustahil dilewati tanpa key. **Soft gate:** masih mungkin, tetapi jauh lebih sulit.
- Rangkuman: *Lock menyatakan syarat. Key mengubah apa yang mungkin dilakukan pemain.*

### 6.2 Tunjukkan Masalah Sebelum Solusi (Lock-first vs Key-first)
| | **Lock-first** | **Key-first** |
|---|---|---|
| Alur | Lihat lock → penasaran → cari solusi → dapat key → kembali → buka → payoff | Dapat key → belum tahu gunanya → eksplorasi → temukan lock → cocokkan → surprise/convenience |
| Efek | Tujuan jelas, eksplorasi aktif, rasa menyelesaikan masalah. **Need muncul sebelum solution.** | Discovery, eksperimen, cocok untuk struktur terbuka. **Solution ditemukan sebelum need.** |
| Kekuatan | Problem-solving | Efek berbeda (bukan "salah") |

**Agar lock-first bekerja:**
1. Lock terbaca & mudah diingat.
2. Mapping key-nya jelas.
3. Rute kembali tidak merepotkan (boleh ingatkan pemain saat key diperoleh).

> Lock-first adalah **heuristik kuat, bukan hukum tanpa pengecualian**. Urutan adalah pilihan desain: tentukan rasa yang ingin diciptakan.

### 6.3 Lock-and-Key Mengatur Progresi
Menghubungkan tiga lapisan:
- **Mission:** apa yang wajib terjadi? (prerequisite: lihat gate boss → temui NPC → dapat izin → kembali → buka gate → hadapi boss)
- **Game Space:** di mana dan lewat rute apa? (urutan menjadi rute; menentukan perjalanan, jarak, **backtracking**; ada *cabang pencarian*)
- **Skill Atom:** apa yang harus dipahami/dikuasai?
- **= Progresi yang terasa.**
- Alat: Machinations untuk state/prerequisite; Excalidraw & Construct untuk ruang fisik.

### 6.4 Prinsip Rancang Minggu 10
1. Rancang lock dan key **sebagai pasangan**; pastikan hubungannya **terbaca** oleh pemain.
2. Pakai **lock-first** untuk problem-solving (tunjukkan need sebelum solution jika ingin pencarian aktif).
3. Gunakan untuk **mengatur progresi**: prerequisite, rute, urutan pengalaman; hubungkan Mission, Game Space, Skill Atom.

**Alur:** Tunjukkan kebutuhan → buka pencarian → berikan key → kembali → payoff.

---

## 7. Bacaan Tambahan — Lock-and-Key Mechanisms (parafrase)

### 7.1 Cakupan istilah
Dalam game dengan banyak level, lock-and-key dipakai untuk **mengontrol progres pemain**. Bisa literal (Doom: keycard merah/kuning/biru untuk pintu berwarna sama; The Legend of Zelda: small key & master key menuju boss), tetapi istilah ini mencakup **mekanisme apa pun yang mengontrol akses ke bagian level**.
- *Adventure* (asli): ular menghalangi jalan (lock); hanya bisa diusir dengan melepas burung dari sangkar (key).
- *Zelda* (Forest Temple): monyet, bomblings, boomerang adalah contoh key non-literal.

### 7.2 Mengapa lock sebaiknya ditemukan sebelum key (3 alasan)
1. **Mencegah kebiasaan memungut semuanya.** Jika key selalu ditemui sebelum lock, pemain mengoleksi semua benda "just in case", lalu saat bertemu lock ia **mencoba semua isi inventory**. Ini membuat gameplay dangkal (kelemahan adventure game lama).
2. **Key lebih mudah dikenali.** Jika lock/key tidak tampak seperti lock/key sungguhan, pemain yang sudah melihat lock lebih mudah menebak fungsi key, lalu **membentuk niat untuk kembali**. Pemain jadi **aktif** dan merasa **pintar** karena menyimpulkannya sendiri.
3. **Rasa progres.** Pemain bisa melewati rintangan yang sebelumnya mustahil → perasaan kemajuan dan pencapaian. *Hati-hati frustrasi*: anak-anak dan pemain kasual kurang toleran terhadap hambatan.

**Catatan:** urutan lock-sebelum-key **tidak selalu bisa dijamin**; tergantung topologi. Pada dunia terbuka pemain mungkin menemukan key lebih dulu (bahkan tanpa menyadarinya sebagai key).

### 7.3 Memetakan Mission ke Game Space
*(Mission = kumpulan tugas untuk menyelesaikan level.)*

Mission awal biasanya **linear**, terutama di level pengenalan mekanik. Memetakan mission linear ke ruang yang juga linear (Figure 11.1) jarang jadi opsi terbaik.

| Figure | Struktur | Pelajaran |
|---|---|---|
| **11.1** | Mission linear `Start → ○ → ○ → ⚔ → ○ → Goal` dipetakan ke ruang linear. Sword didapat di tengah dan membantu mengalahkan boss di akhir. | Kasus paling ekstrem: mission linear = ruang linear. |
| **11.2** | `Start → ○ → 🔑 → 🔒 → ⚔ → Goal` dipetakan ke ruang **nonlinear**. | Lock-and-key memungkinkan **memajukan lock** (lebih dekat ke titik masuk level) sehingga ruang jadi nonlinear namun urutan tugas tetap sama. Memundurkan lock secara teori bisa, tapi **memajukan lock** lebih masuk akal (lock sebelum key). |
| **11.3** *(tidak disertakan)* | **Banyak key untuk satu lock** (contoh: monyet di Forest Temple). | Memberi pemain **pilihan** dan variasi; tanpa ini solusi level selalu sama untuk semua pemain. |
| **11.4** | `Start → ○ → 🔑 → (🔒→⚔) dan (🔒→Goal)`: **satu key membuka banyak lock.** | **Contoh buruk:** pemain bisa bertemu boss sebelum menemukan sword → level terpotong / masalah bagi pemain. (Boomerang di Forest Temple adalah contoh satu key untuk banyak lock.) |
| **11.5** | Satu key untuk banyak lock **+ mekanisme lock-and-key tambahan** (key kedua + lock kedua sebelum Goal). | **Solusi 1:** tambahkan lock-and-key ekstra agar lock tetap berada sebelum key dan jalur tidak jadi shortcut. |
| **11.6** | Banyak lock untuk satu key **dicerminkan** dengan banyak key untuk satu lock (cabang lain punya key sendiri menuju lock akhir). | **Solusi 2:** *mirror* "banyak lock" dengan "banyak key". |

> Catatan: gambar Figure 11.4 diunggah dua kali (duplikat); isinya sama.

**Aturan praktis:**
- 1 key → 1 lock: urutan tetap, solusi sama bagi semua pemain.
- Banyak key → 1 lock: memberi **pilihan**.
- 1 key → banyak lock: **berisiko** memotong level; hanya aman bila ditambah lock-and-key ekstra (11.5) atau dicerminkan dengan banyak key (11.6).

### 7.4 Ability sebagai Key
- Lock-and-key di game sebenarnya **lebih sering bukan kunci literal**: bisa berupa switch, atau power-up permanen yang memungkinkan menghancurkan pintu tertentu.
- Strategi umum: kontrol progres dengan **memberi kemampuan permanen yang berfungsi sebagai key** (contoh: **double jump** → menyeberangi celah lebih lebar & mencapai platform lebih tinggi).
- **Aturan emas:** gameplay dibentuk oleh mekanik, maka lock & key harus **berbasis / berinteraksi dengan core mechanic**. Game lompat → ability lompat khusus jadi key. Game pertarungan pedang → ability pedang khusus jadi key.
- **Kesulitan:** ability permanen = **satu key untuk banyak lock** (lihat Figure 11.4). Jika ingin pemain melewati banyak lock sebelum key:
  - waspadai **shortcut tak disengaja**;
  - pemain harus bisa melihat jelas bahwa area itu **terkunci** (bukan sekadar sulit dijangkau);
  - trik: biarkan lock-lock awal mengarah ke **bonus task/reward** yang tidak terlalu mempengaruhi game tetapi memuaskan pemain yang suka eksplorasi.
- **Keunggulan ability-key** (dibanding objek dunia): bisa **dikombinasikan** satu sama lain dan dengan elemen lain (double jump = key untuk celah lebar *atau* menghindari makhluk yang terlalu tinggi untuk dilompati dengan lompatan biasa). Kemampuan mengidentifikasi kombinasi mekanik untuk dijadikan lock & key adalah **skill penting level designer** untuk menciptakan gameplay beragam secara efisien.

### 7.5 Design Challenge (latihan dari bacaan)
> *Sebutkan sebanyak mungkin cara sebuah **pedang** bisa dipakai sebagai key dalam mekanisme lock-and-key. (Jangan merancang level; cukup pikirkan kegunaan alternatif.)*
>
> Contoh arah jawaban: memotong tali/jaring/tanaman penghalang; menghancurkan segel/peti/dinding rapuh; memukul switch yang jauh atau tombol berbentuk kristal; mengalahkan penjaga; memantulkan/menangkis proyektil ke target; menancap sebagai pijakan atau pengganjal pintu; ritual/upacara (pedang sebagai simbol izin); skill pedang tertentu (charge/spin) sebagai gate skill.

### 7.6 Lock-and-Key Machinations
Merujuk Chapter 6 ("Common Mechanisms"): mekanisme key sering berupa **perubahan state sederhana** yang membuka area baru di game space; struktur esensialnya digambarkan dengan diagram Machinations. *(Teks pada materi terpotong di sini; diagramnya tidak disertakan.)* Hubungan dengan slide minggu 10: Machinations dipakai untuk **memodelkan state/prerequisite**, bukan denah fisik.

---

## 8. Minggu 11 — Ability, Gating, Pacing

### 8.1 Ability as Key
| | **Key Item** | **Ability Key** |
|---|---|---|
| Efek | Mengubah **state akses** | Menambah/mengubah **verb** pemain |
| Penggunaan | Biasanya pada gate tertentu | Banyak lock, banyak konteks |
| Masa pakai | Bisa habis atau tetap tersimpan | Sering persisten & reusable |
| Dampak | Tidak selalu menambah aksi baru | Traversal, combat, expression |
| Catatan | Tidak selalu sekali pakai | Tidak selalu permanen |

- **Ability yang kuat = gating + gameplay baru.**
- **Re-traversal:** dunia lama, kemungkinan baru. Alur: (1) Area A — lihat ledge, belum terjangkau → (2) Area B — dapat double jump → (3) kembali ke Area A — sekarang bisa.
- **Visual language harus berkata "belum bisa"**, bukan terasa seperti *invisible wall*.
- Rangkuman: *Ability key yang baik tidak hanya membuka pintu — ia memperluas cara bermain.*

### 8.2 Gating = Syarat Akses
**Gate + syarat terpenuhi → akses berubah.** Ability gating hanyalah satu anggota keluarga:

| # | Jenis | Syarat | Contoh |
|---|---|---|---|
| 1 | **Ability** | Punya verb/kemampuan tertentu | Double jump → ledge tinggi |
| 2 | **Item** | Punya item/inventory state | Keycard → buka pintu |
| 3 | **Story/State** | Quest/world state berubah | Selesaikan misi → jembatan dibuka |
| 4 | **Knowledge** | Pemain tahu pola/informasi | Tahu kode → panel terbuka |
| 5 | **Skill** | Pemain cukup menguasai aksi (sering **soft gate**) | Wall-jump presisi → jalur sulit |
| 6 | **Time/Resource** | Waktu lewat/threshold tercapai (bedakan in-game vs real-time) | Malam tiba / resource cukup |

**Checklist tiap gate:**
1. Syaratnya **terbaca**?
2. Pemain **tahu apa yang berubah**?
3. Ada **rute alternatif**?
4. **Friksinya sesuai tujuan**?

### 8.3 Pacing ≠ Difficulty
- **Difficulty:** seberapa besar tuntutan untuk berhasil ("seberapa sulit?").
- **Pacing:** ritme tekanan, pelepasan, belajar, eksplorasi ("kapan pemain ditekan atau diberi ruang?").
- Kurva ideal: puncak (Test, Combine) bergantian dengan lembah (Recovery, Learning/Exploration), sementara **tren jangka panjang naik** menuju *Mastery Peak*.
- **Ability unlock** sering menjadi **empowerment + learning beat**. Urutan setelah dapat ability: Coba aman → Pakai bebas → Buka lock lama → Uji & gabungkan.
- **Lembah bukan berarti konten kosong.**
- Pola: **Tekan → Lepaskan → Ajarkan → Naikkan lagi dengan konteks baru.**

### 8.4 Prinsip Rancang Minggu 11
1. Ability key memperluas cara bermain (reusable, banyak konteks) — rancang gameplay baru, bukan "keycard berbentuk skill".
2. Gating adalah syarat akses — pilih gate berdasarkan urutan dan rasa yang ingin dibentuk.
3. Bedakan pacing dan difficulty — naikkan tantangan, tetapi beri recovery dan ruang belajar.

**Alur:** Tease gate → Dapat ability → Coba → Re-traverse → Uji & gabungkan.

---

## 9. Minggu 12 — Beat Chart

### 9.1 Konsep
- **Beat** = satu aktivitas atau peristiwa yang mengubah pengalaman pemain.
- **Beat chart** = peta ritme level. Contoh urutan 7 beat: 1 Orientasi → 2 Skill baru → 3 Uji → 4 Reward/jeda → 5 Kombinasi → 6 Klimaks → 7 Resolusi (sumbu Y: intensitas 0–5; sumbu X: urutan/progress level).
- **Intensitas = perhatian + tekanan + tempo.** Bukan otomatis sama dengan difficulty; **tetapkan arti skala sebelum memberi skor.**
- **3 cara memetakan beat:** (a) **Beat sheet** — daftar urutan momen; (b) **Flowchart** — hubungan dan cabang; (c) **Intensity plot** — ritme berdasarkan satu metrik *(versi yang dipakai kelas minggu 12)*.
- Tiap titik harus menjawab: **apa yang terjadi — dan kenapa di sini?**

### 9.2 Workflow: dari observasi menjadi peta ritme
1. **Daftarkan beat** (skill baru, musuh, reward, jeda, boss).
2. **Tulis alasannya** (apa yang berubah bagi pemain?).
3. **Pilih metrik** (intensitas, tension, tempo, atau beban kognitif).
4. **Beri skor 0–5** dengan patokan konsisten.
5. **Plot & baca pola** (cari kontras, repetisi, overload, gap).

**Anchor skala 0–5** (ubah sesuai genre & tujuan level):
| Skor | Label | Makna |
|---|---|---|
| 0 | Tenang | orientasi / aman |
| 1–2 | Ringan | eksplorasi / latihan |
| 3 | Fokus | tantangan utama |
| 4 | Tegang | kombinasi / tekanan tinggi |
| 5 | Puncak | klimaks yang disengaja |

**Format catatan per beat:**
| Beat | Jenis | Alasan | Skor |
|---|---|---|---|
| Pintu boss | anticipation | membangun tekanan | 4 |
| Ruang aman | recovery | memberi napas | 1 |

- **Skor adalah alat diskusi, bukan angka objektif.**
- Urutan kerja: **Amati → Namai beat → Jelaskan fungsi → Baru beri skor.**

### 9.3 Diagnosis pola
| Pola | Masalah | Pertanyaan diagnosis |
|---|---|---|
| **Terlalu flat** | Kontras kecil, aktivitas terasa berulang | Apa yang bisa diubah: aktivitas, ruang, informasi, atau tekanan? |
| **Tinggi tanpa recovery** | Puncak kehilangan makna, pemain berisiko lelah | Di mana pemain perlu bernapas, memahami, atau menikmati hasil? |
| **Reward menumpuk** | Feedback progres datang terlambat / tidak terbaca | Perlu dipindah, dipecah, atau memang sedang membangun *delayed payoff*? |

- **Pola tidak otomatis salah — ia salah jika bertentangan dengan intended experience.**
- **Beat chart = prototipe pacing berbiaya rendah; graybox = prototipe ruang & gameplay.** Dipakai bersama, bukan disamakan.
- Prinsip biaya: *lebih murah memindah titik diagram daripada membongkar level jadi.*

### 9.4 Prinsip Rancang Minggu 12
1. Rancang ritme sebelum detail: daftar beat → grafik intensitas → graybox/blockout.
2. Tiap beat harus punya fungsi: momen → perubahan → metrik → alasan. *Satu titik tanpa alasan hanyalah angka.*
3. Baca pola, bukan cari rumus: bandingkan dengan intended experience dan hasil playtest; reward dan pacing harus **disengaja**, tidak harus selalu merata.

**Penutup Blok D:** Lock-key → Ability key → Pacing → Beat chart.

---

## 10. Glosarium

| Istilah | Arti |
|---|---|
| **Finger** | Cabang kecil dari jalur utama; wajib berujung reward (aturan Scott Rogers) |
| **Weenie** | Landmark yang menarik pemain dari jauh (istilah dari Disneyland) |
| **Sightline** | Garis pandang pemain ke weenie/titik menarik |
| **Verticality** | Variasi ketinggian (naik-turun) yang mengubah apa yang dilihat, ditemukan, dilakukan |
| **Prospect** | Ruang terbuka yang memberi informasi sebelum bertindak; tidak harus tinggi |
| **Refuge** | Perlindungan yang mengurangi paparan tanpa menutup semua pandangan |
| **Paparan (exposure)** | Seberapa mudah pemain terlihat/diserang |
| **Evocative space** | Ruang yang memanggil memori genre/dunia yang sudah dikenal pemain |
| **Embedded narrative** | Cerita yang ditanam sebagai jejak/bukti dalam objek dan susunan ruang |
| **Show, don't tell** | Ruang memberi petunjuk tanpa menjelaskan semuanya |
| **Spatial reward / Payoff spasial** | Reward berupa ruang: vista, ruang meditatif, akses baru, shortcut, reveal naratif |
| **Reveal** | Momen antisipasi saat ruang mulai memperlihatkan area berikutnya |
| **Kontras** | Perbedaan ukuran/kepadatan/warna antar ruang yang membuat titik spesial terasa |
| **Toy** | Mekanik/interaksi yang sudah menyenangkan, belum terarah |
| **Playground** | Toy yang diorganisasi menjadi level terstruktur |
| **Mission** | Logika tugas (urutan, syarat, ketergantungan); abstrak |
| **Game Space** | Ruang konkret: lokasi, koneksi, jarak |
| **Topologi** | Bentuk hubungan ruang (gang, pulau, kombinasi) |
| **Skill Atom** | Loop belajar terkecil: Action→Simulation→Feedback→Modeling |
| **Mental model** | Dugaan sebab-akibat yang dibentuk pemain |
| **Tutorial implisit** | Mengajar lewat ruang & feedback, bukan teks |
| **Lock** | Kondisi yang menghalangi progres |
| **Key** | Kemampuan/state/benda yang memenuhi syarat lock |
| **Mapping** | Hubungan lock↔key yang harus terbaca pemain |
| **Hard / Soft gate** | Mustahil tanpa key / masih mungkin tapi jauh lebih sulit |
| **Lock-first / Key-first** | Pemain lihat masalah dulu / dapat solusi dulu |
| **Backtracking** | Kembali ke area lama (rute kembali) |
| **Key item vs Ability key** | Mengubah state akses vs mengubah verb pemain |
| **Re-traversal** | Menjelajah ulang area lama dengan kemampuan baru |
| **Invisible wall** | Hambatan tanpa penjelasan visual (hindari; gunakan visual "belum bisa") |
| **Gating** | Syarat akses (ability, item, story, knowledge, skill, time/resource) |
| **Difficulty** | Besarnya tuntutan untuk berhasil |
| **Pacing** | Ritme tekanan, pelepasan, belajar, eksplorasi |
| **Beat / Beat chart** | Peristiwa pengubah pengalaman / peta ritme level |
| **Intensity plot** | Grafik skor 0–5 per beat berdasarkan satu metrik |
| **Delayed payoff** | Reward yang sengaja ditunda |
| **Graybox / Blockout** | Prototipe ruang tanpa detail visual |
| **Machinations** | Alat pemodelan state/ekonomi/prerequisite game |

---

## 11. Panduan Terapan untuk Agent

### 11.1 Saat diminta **merancang level**, ikuti urutan:
1. **Pastikan toy** (mekanik inti) sudah menyenangkan.
2. **Tulis mission** sebagai flowchart/node graph (logika saja).
3. **Pilih topologi** game space (alley / island / kombinasi) dan jelaskan efek pacing/agency-nya; tawarkan >1 opsi.
3b. **Isi ruang dengan toolkit mg 3–5:** finger berujung reward; weenie + sightline sebagai arah tanpa perintah; verticality; prospect & refuge sesuai emosi/gameplay; evocative/embedded dan reward space di **beberapa titik terpilih** (bukan semua).
4. **Tentukan skill atom** yang diajarkan; rancang Perkenalkan → Ulangi → Variasikan → Gabungkan.
5. **Rancang lock-and-key** sebagai pasangan; pilih lock-first atau key-first sesuai rasa yang diinginkan; pilih jenis gating yang tepat.
6. **Buat beat chart** (daftar beat + alasan + skor 0–5) sebelum detail level.
7. **Diagnosis pola** (flat? tanpa recovery? reward menumpuk?) lalu revisi.
8. **Graybox → playtest → iterasi.**

### 11.2 Saat diminta **mereview level/desain**, periksa:
- [ ] Setiap **finger** berujung reward (sekecil apa pun)? Ada **weenie** yang terlihat dari jauh tanpa panah/teks?
- [ ] Ada **verticality** (sedikit pun) atau variasi lain agar tidak monoton?
- [ ] **Prospect** memberi informasi (orientasi/ancaman/rute)? **Refuge** punya celah pandang dan jalur keluar, dan tidak dianggap jaminan aman?
- [ ] Evocative vs embedded dibedakan? **Payoff spasial** punya usaha → antisipasi → kedatangan? Titik spesial **dipilih**, bukan semua ruang?
- [ ] Mission dan game space dipisah dengan jelas?
- [ ] Setiap lock terbaca, dan mapping lock↔key jelas?
- [ ] Lock ditemui sebelum key (atau ada alasan desain yang disengaja)?
- [ ] Ada risiko **satu key → banyak lock** yang memotong level (Figure 11.4)? Sudah diatasi (11.5/11.6)?
- [ ] Rute kembali (backtracking) tidak merepotkan? Ada pengingat saat key didapat?
- [ ] Gate punya visual "belum bisa", bukan invisible wall?
- [ ] Ada rute alternatif / soft gate bila perlu?
- [ ] Skill atom lengkap (feedback jelas terlihat/terdengar)? Biaya gagal rendah di awal tapi tidak tanpa konsekuensi?
- [ ] Variasi mengubah **satu parameter** per waktu?
- [ ] Pacing ≠ difficulty: ada recovery & learning beat? Ability unlock jadi empowerment + learning beat?
- [ ] Beat chart: tiap titik punya alasan? Skala 0–5 didefinisikan? Pola sesuai intended experience?

### 11.3 Pilihan alat
| Kebutuhan | Alat |
|---|---|
| Logika mission, prerequisite, state | Flowchart/node graph, **Machinations** |
| Denah ruang | **Excalidraw** |
| Prototipe/bangun level | **Construct** (graybox) |
| Ritme level | Beat sheet / flowchart / intensity plot |
| Kontras ruang (ukuran, kepadatan, warna) | Tools yang dipakai kelas; tidak perlu grafis canggih (mg 5) |
| Praktikum prospect/refuge | Praktikum **3D** (skala, tinggi, sempit terasa dari mata pemain; mg 4) |

### 11.4 Prinsip yang sering dilanggar (hati-hati)
- Membiarkan **finger kosong** di ujungnya (merusak kepercayaan pemain).
- Memakai **panah/teks "pergi ke sini"** padahal weenie + sightline bisa memancing pilihan pemain.
- Menganggap **prospect harus selalu dari ketinggian**, atau **refuge = tertutup total / pasti aman**.
- Membuat **semua ruang spesial** (melelahkan) atau menganggap reward harus berupa item dan harus di akhir.
- Menganggap evocative space harus selalu sedih/tragedi.
- Mencampur **mission** dan **game space** dalam satu diagram.
- Menyamakan **pacing dengan difficulty**, atau **intensitas dengan difficulty**.
- Menjadikan ability hanya "keycard berbentuk skill".
- Mengajar hanya lewat teks.
- Memberi skor beat **sebelum** menjelaskan fungsinya.
- Menganggap lock-first sebagai hukum mutlak (itu heuristik).
- Menganggap pola flat/tinggi/reward-menumpuk otomatis salah (salah hanya bila bertentangan dengan intended experience).
- Menghilangkan **semua** konsekuensi saat tutorial (yang benar: biaya gagal rendah).

### 11.5 Rantai sebab-akibat ringkas (untuk penalaran)
```
Pemain harus tetap penasaran → Finger+reward, Weenie+sightline, Verticality (mg 3)
  → ritme lihat/terpapar/terlindung → Prospect & Refuge (mg 4)
  → ruang memberi makna & payoff → Evocative/Embedded + Reward Space + kontras (mg 5)
Toy sudah enak
  → butuh arah → Mission (logika) + Game Space (ruang)
  → pemain harus belajar → Skill Atom (loop) diajarkan lewat ruang (Perkenalkan→Ulangi→Variasikan→Gabungkan)
  → progres perlu dikontrol → Lock-and-Key / Gating (+ Ability as Key, re-traversal)
  → pengalaman perlu ritme → Pacing (tekan/lepas/ajar/naik) 
  → ritme perlu dirancang & diuji murah → Beat Chart + Graybox
  → semuanya diverifikasi lewat Playtest → Iterasi
```

---

## 12. Catatan Keterbatasan Sumber
- Minggu 1, 2, 6, dan 8 tidak ada pada materi yang diunggah (mis. materi *Island/Alley* minggu 2 hanya disinggung dari slide minggu 3 dan 7).
- Materi minggu 3, 4, 5 berasal dari **gambar slide infografis** (W3: 5 slide, W4: 4 slide, W5: 6 slide) dan diringkas dari teks yang terbaca di gambar; contoh/ilustrasi yang tidak bertuliskan hanya dideskripsikan singkat.
- Slide minggu 4 menyebut **praktikum 3D**, tetapi materi praktikumnya tidak disertakan. Slide minggu 3 menyebut **"Update Mind Map"** (anti-bosan → finger, weenie, verticality); mind map lengkapnya tidak tersedia.
- Bagian 3A (sintesis lintas minggu) adalah **hubungan yang disusun penyusun** untuk membantu penalaran, bukan kutipan slide.
- Figure 11.3 (banyak key untuk satu lock) hanya dijelaskan lewat teks, gambarnya tidak tersedia.
- Bagian "Lock-and-Key Machinations" pada bacaan tambahan terpotong; detail diagram Machinations tidak tersedia.
- Contoh jawaban *Design Challenge* pada bagian 7.5 adalah saran, bukan bagian dari sumber.
