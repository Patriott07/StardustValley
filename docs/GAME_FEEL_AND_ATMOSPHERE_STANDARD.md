# Game Feel, First Impression & Atmosphere Engineering Standard

Dokumen standar teknis ini disusun berdasarkan materi **Atmosphere Game** dan **First Impression Of Game (Tiga Pilar Polishing & Game Feel)** sebagai panduan wajib dalam setiap perancangan, audit, dan penyempurnaan game 3D/2D (khususnya berbasis **Three.js / WebGL + React + Web Audio**).

---

## 1. Filosofi Dasar: Aturan 5–10 Detik & Anti-Feature-Creep

1. **First Impression (5–10 Detik Pertama)**: Pemain menilai apakah sebuah game terasa hidup dan menarik hanya dalam **5–10 detik pertama** melalui **Visual & Experience**.
2. **Good Visual ≠ 3D Realistic/Anime**: Grafis sederhana atau low-poly tetap terasa memukau apabila ditopang oleh **Game Juice**, **Visual Audio Feedback**, **Pencahayaan**, dan **Polishing Filter** yang solid.
3. **Stop Feature Creep**: Jangan menumpuk fitur baru yang setengah matang. Perkuat *core loop* yang ada hingga setiap aksi kecil terasa memuaskan (*tactile*), terbaca jelas, dan kohesif secara atmosfer.

---

## 2. Tiga Pilar Game Juice

### Pilar 1: Identity Visual (Identitas & Konsistensi Visual)
- **Konsistensi Palet & Material**: Gunakan palet warna terarah (aturan 60-30-10 antara warna dominan dunia, permukaan struktural, dan aksen interaktif/UI).
- **Siluet & Komposisi**: Pastikan *landmark/weenie* terbaca dari titik spawn tanpa tertutup kabut berlebih atau elemen HUD.
- **Kontras Material & Grounding**: Gunakan `MeshStandardMaterial` / `MeshPhysicalMaterial` dengan perbedaan `roughness` & `metalness` yang jelas antar bagian serta *contact shadow* agar aktor/objek tidak terlihat melayang.

### Pilar 2: Visual & Audio Feedback (Siklus Aksi → Umpan Balik)
Setiap input pemain (*berjalan, melompat, melempar pancing, memukul/menarik, membuka peti, berlayar, masuk/keluar zona, interaksi UI*) wajib memicu umpan balik lintas kanal:

1. **Game Feedback (Kinematika & Fisika Tubuh)**:
   - **Squash & Stretch**: Berikan sedikit regangan vertikal saat melompat dan kompresi singkat saat mendarat, lalu kembalikan ke skala normal dengan *exponential damping* (`THREE.MathUtils.damp`).
   - **Body Lean & Banking**: Karakter/perahu memiringkan badan ke arah belok dan mencondong ke depan saat bergerak.
   - **Tool / Prop Motion**: Alat (joran pancing, pelampung, tutup peti, rune) harus melentur/bergetar/terbuka merespons status aksi (*casting, biting, reeling, opened*).

2. **Audio Feedback (Web Audio Layering)**:
   - **Tactile SFX**: Pisahkan karakter suara untuk tiap permukaan (`sand`, `grass`, `stone`, `wood`, `water`), lompat, mendarat, lemparan pancing, gigitan, tarikan (*reel tick*), buka peti sesuai kelangkaan (*normal/rare/legendary*), transaksi koin/stardust, segel akar, dan klik UI.
   - **Dynamic Environmental Filtering**: Sesuaikan frekuensi filter audio (*low-pass*) dan harmoni musik sesuai lokasi (udara terbuka cerah vs gema goa gelap vs redaman bawah laut).

3. **Camera Feedback (Kamera Hidup & Responsif)**:
   - **Trauma-Based Camera Shake**: Gunakan variabel `trauma` (`0..1`) dengan peluruhan halus dan energi kuadratik (`trauma * trauma`) untuk guncangan kamera saat mendarat keras, gigitan ikan, membuka peti langka, trauma air, dan aktivasi segel/akhir ritual. Terapkan offset shake *setelah* smoothing kamera agar tidak beradu dengan damping.
   - **Dynamic FOV Kick**: Lebarkan FOV secara halus saat kecepatan meningkat (berlayar/melompat jauh) dan sempitkan sedikit untuk fokus saat *reeling*, dialog, atau *prospect overlook*.
   - **Smooth Damping & Anti-Clipping**: Gunakan *exponential damping* (`1 - Math.exp(-k * dt)`) dan *raycast occlusion pull-in* agar kamera tidak pernah menembus tebing/bangunan.

4. **UI Feedback (Responsif $\le 200\text{ms}$ & Jelas)**:
   - **Micro-Response**: Tombol, hotbar, dan bar memancing harus memberi respons visual instan (`<= 200ms`) tanpa menghalangi tengah viewport.
   - **Floating Delta / Toast Feedback**: Tampilkan perubahan angka/status penting (*+Coin, +Stardust, Spesies Baru, Oksigen Kritis*) secara eksplisit—jangan pernah hanya mengandalkan perubahan warna (*no hue-only signaling*).
   - **Non-Intrusive State Vignette**: Berikan sinyal tepi layar saat oksigen kritis atau terkena trauma air.

5. **Particle Feedback (Pooled Burst & Surface Ripples)**:
   - Gunakan *object pooling* (`THREE.InstancedMesh` + pool cincin gelombang) dengan alokasi memori di luar *render loop* (**Zero GC in `tick()`**).
   - **Action Bursts**:
     - Debu langkah/lompat/mendarat di tanah.
     - Cipratan air + *expanding ripple ring* saat pelampung jatuh, ikan menggigit, atau berlayar cepat.
     - Semburan kilau (*gold / purple / teal / crimson burst*) saat membuka peti, mengambil harta, mengaktifkan segel, dan penukaran Stardust.

### Pilar 3: Polishing Filter (Lighting, Post-Processing & Shader)

> **Catatan Performa WebGL**: Pada GPU hardware (`!isSoftwareGl`), jalankan pipeline `EffectComposer` penuh (`HalfFloatType`). Pada Software WebGL (`SwiftShader/llvmpipe`), lewati pass multi-screen berat agar frame pacing tetap stabil sementara *lighting*, *fog*, *camera shake*, dan *particle bursts* tetap identik.

#### A. Lighting & Depth
- **3-Point + Atmospheric Rig**: Gabungkan Key Light hangat (`DirectionalLight` dengan shadow terkalibrasi), `HemisphereLight` langit/tanah untuk gradasi bayangan alami, Rim Light untuk memisahkan siluet dari cakrawala, serta *local point/spot lights* pada area misterius (goa gelap, retakan merah dasar laut, peti langka).
- **Horizon-Matched Fog**: Warna `scene.fog` harus menyatu dengan gradasi horizon *sky dome* dan berubah mulus antar zona (cerah terbuka $\leftrightarrow$ biru dalam bawah laut $\leftrightarrow$ pekat redup dalam goa).

#### B. Post-Processing Stack (Checklist Parameter dari Materi *Atmosphere Game*)
1. **Tonemapping**: `ACESFilmicToneMapping` (memetakan nilai HDR matahari, lampu, dan emissive agar tampilan sinematik tanpa *clipping* putih datar).
2. **Bloom (`UnrealBloomPass`)**: Hanya memendar pada elemen bercahaya tinggi (`threshold` terkalibrasi $\approx 0.78$) — matahari, lentera, retakan Pohon Agung, aura peti langka/legendaris, hotspot memancing, dan efek ritual.
3. **Color Adjustments**: Kontrol dinamis `Post Exposure`, `Contrast`, dan `Saturation` per bioma/keadaan.
4. **White Balance (`Temperature` & `Tint`)**:
   - Siang/sore hangat (*golden cozy*): Temperature positif halus.
   - Bawah laut & malam/goa: Temperature dingin (*cool cyan/slate*) untuk kontras emosional.
5. **Split Toning (`Shadows Tint`, `Highlights Tint`, `Balance`)**: Pisahkan rona bayangan dan sorotan terang (mis. bayangan biru-teja lembut + sorotan keemasan hangat di luar ruangan; bayangan indigo gelap + sorotan merah di Area 4).
6. **Vignette (`Intensity` & `Smoothness`)**: Lembut di area terbuka agar pandangan tetap lega; mengencang di dalam goa gelap, bawah laut, atau saat oksigen menipis / fokus dialog.
7. **Depth of Field / Focus Softness**: Pengaburan lembut di tepi/latar saat dialog atau *cinematic overlook* agar mata pemain terkunci pada subjek utama.
8. **Film Grain (`Intensity`)**: Nol/sangat minimal di pantai cozy agar bersih; ditingkatkan tipis di dalam Goa Gelap dan Palung Laut Area 4 untuk kesan misterius & analog.
9. **Chromatic Aberration (`Intensity`)**: Sangat halus pada kondisi normal; melonjak sesaat sebagai *impact feedback* saat trauma air, gigitan ikan besar, aktivasi segel, atau oksigen rendah.
10. **Lens Distortion (`Intensity`)**: Kelengkungan lensa halus saat menyelam ke dalam air atau saat terkena *shock/trauma feedback*.

#### C. Shaders
- **Material Shaders**: Gelombang permukaan air (`onBeforeCompile` agar tetap menerima refleksi PBR & specularity matahari) + puncak busa ombak + denyut emissive retakan Pohon Agung.
- **Fullscreen Shaders**: Terpadu dalam satu `ShaderPass` komposit di `EffectComposer` untuk menjaga efisiensi *draw call* dan *bandwidth* GPU.

---

## 3. Matriks Mood Atmosfer per Zona (Referensi Penerapan)

| Zona / Status | Emosi & Beat | Lighting & Fog | White Balance & Split Toning | Post-Processing Focus |
| :--- | :--- | :--- | :--- | :--- |
| **Area 1 · Pulau Senja** | Hangat, Damai, Cozy (Beat 1) | Cerah hangat, kabut horizon tipis | Temp hangat, Highlight emas, Shadow sejuk lembut | Bloom lembut matahari/lentera, Vignette tipis, Grain 0 |
| **Area 2 · Lautan Luas** | Segar, Bebas, Berpetualang (Beat 2) | Terang lapang, kilau ombak PBR | Temp netral-segar, Saturasi biru-teja sedikit naik | Bloom kilau hotspot & lentera perahu, FOV lebih lega |
| **Area 3 · Hutan & Goa** | Misterius, Gelap (Beat 3) | Hutan teduh $\rightarrow$ Goa sangat gelap + Senter | Temp dingin, Contrast lebih tajam di dalam goa | Vignette kuat + Film Grain tipis saat di dalam goa |
| **Area 4 · Dasar Laut** | Dalam, Magis, Menegangkan (Beat 2) | Kabut laut dalam + pendar merah retakan | Temp sangat sejuk + Shadow teal / Highlight merah | Lens Distortion ringan air, Bloom merah retakan, CA saat O2 rendah |
| **Area 5 · Pohon Agung** | Sakral, Klimaks $\rightarrow$ Lega (Beat 4 $\rightarrow$ Akhir) | Pendar retakan merah $\rightarrow$ Biru cerah kehidupan | Highlight sakral keemasan/merah $\rightarrow$ Biru kristal | Bloom tinggi pada retakan/segel, DOF fokus saat ritual & ending |

---

## 4. Checklist Audit Sebelum Build Final

- [ ] **First 10 Seconds**: Apakah frame pertama langsung menampilkan *identity visual*, *weenie* yang jelas, langit atmosferik, serta animasi dunia hidup?
- [ ] **No Silent Actions**: Apakah lompat, mendarat, melangkah, melempar pancing, membuka peti, transaksi, dan klik UI memiliki umpan balik audio + visual/partikel?
- [ ] **Camera Juice**: Apakah *camera shake* (trauma decay) dan *FOV kick* aktif pada momen benturan/hadiah tanpa membuat mual (*nausea-free*)?
- [ ] **Polishing Filter Active**: Apakah Tonemapping ACES, Bloom selektif, Color Adjustments, White Balance, Split Toning, Vignette, Chromatic Aberration, Lens Distortion, dan Film Grain terkalibrasi per bioma?
- [ ] **Zero Allocation in Loop & Software WebGL Guard**: Apakah seluruh partikel & matematika memakai pre-allocated buffer/vector dan menghormati `isSoftwareGl`?
