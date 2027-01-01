# Borang persetujuan: ujian kebolehgunaan prototaip PawKind

> **Note for Daniel – review before use.** The team wrote this Malay form as a
> draft translation of the [English form](consent-form-en.md). Daniel must
> review it before he uses it with real persons (memory #2447). If possible, a
> native speaker of Bahasa Melayu checks it too. The two forms have the same
> consent items and the same data table. The source is
> [docs/task-scripts.md](../task-scripts.md), section 4. The open items of
> [Daniel must confirm](../task-scripts.md#daniel-must-confirm) also apply.
>
> **Nota:** Borang ini ialah terjemahan draf. Daniel mesti menyemak borang ini
> sebelum ia digunakan dengan peserta sebenar.

---

## Maklumat untuk peserta ujian

1. **Tujuan.** Kami menguji prototaip aplikasi kutipan dana untuk pusat
   perlindungan haiwan. Ujian ini menilai aplikasi, bukan anda.
2. **Tiada wang sebenar.** Semua pembayaran dalam aplikasi ialah simulasi.
   Tiada wang sebenar berpindah. Jangan sekali-kali masukkan maklumat kad
   sebenar.
3. **Sukarela.** Anda memilih sama ada untuk mengambil bahagian. Anda boleh
   berhenti pada bila-bila masa tanpa memberi sebab. Selepas sesi, anda boleh
   meminta Daniel memadamkan data anda.
4. **Data anda.** Jadual di bawah menerangkan data yang kami simpan, lokasinya,
   siapa yang boleh melihatnya dan berapa lama data itu disimpan.
5. **Hubungi.** Untuk soalan dan permintaan pemadaman, hubungi Daniel:
   ______________________ (Daniel mengisi butiran hubungan).

## Persetujuan

Berikan jawapan berasingan bagi setiap perkara. Anda mesti menjawab "Ya" bagi
dua perkara pertama untuk mengambil bahagian. Perkara lain ialah pilihan anda.
Jawapan "Tidak" tidak mengubah sesi.

| Perkara | Wajib | Ya | Tidak |
|---|---|---|---|
| Saya berumur 18 tahun atau lebih. | Ya | ☐ | ☐ |
| Saya mengambil bahagian dalam sesi ujian. | Ya | ☐ | ☐ |
| Pasukan merakam skrin semasa sesi. | Tidak | ☐ | ☐ |
| Pasukan merakam suara saya semasa sesi. | Tidak | ☐ | ☐ |
| Pasukan boleh menggunakan kata-kata saya sebagai petikan tanpa nama dalam dapatan. | Tidak | ☐ | ☐ |

Kami hanya merekodkan "18 tahun atau lebih: ya", bukan umur anda. Kami tidak
merakam wajah anda dalam video.

| | |
|---|---|
| Nama | |
| Tarikh | |
| Tandatangan | |
| Kod (diisi oleh Daniel) | P__ |

## Data, lokasi simpanan dan tempoh simpanan

| Data | Sebab | Lokasi simpanan | Siapa boleh akses | Tempoh simpanan |
|---|---|---|---|---|
| Nama dan butiran hubungan | Untuk mengatur sesi dan menjawab permintaan pemadaman | Folder penyelidikan peribadi Daniel: storan yang disulitkan, tidak sekali-kali dalam repo, aplikasi demo atau buku nota Kaggle | Daniel | Dipadam pada 31 Mei 2027 |
| Borang persetujuan yang ditandatangani | Bukti persetujuan | Folder penyelidikan peribadi Daniel | Daniel | Dipadam pada 31 Mei 2027 |
| Kunci daripada nama kepada kod (P1 hingga P8) | Untuk memadamkan data seseorang atas permintaan | Folder penyelidikan peribadi Daniel | Daniel | Dipadam pada 31 Mei 2027 |
| Rakaman skrin dan suara (hanya dengan persetujuan) | Untuk meneliti semula sesuatu halangan | Folder penyelidikan peribadi Daniel. Sesi jarak jauh dirakam secara setempat, bukan dalam awan perkhidmatan panggilan video. | Daniel | Dipadam 30 hari selepas sesi |
| Nota sesi dengan kod (P1 hingga P8), bukan nama | Untuk mencari halangan dan menyusunnya mengikut keutamaan | Folder penyelidikan peribadi Daniel | Daniel, dan pasukan untuk analisis | Dipadam pada 31 Mei 2027 |
| Persediaan: peranti, pelayar, teknologi bantuan, tetapan dan bahasa | Untuk mengulangi sesuatu halangan | Dalam nota sesi | Daniel, dan pasukan untuk analisis | Dipadam bersama nota sesi |
| Data yang ditaip ke dalam prototaip | Perlu untuk tugasan | Pelayar pada peranti ujian, dalam kunci baris di bawah. Derma simulasi dan tajaan simulasi juga menambah satu rekod ke pangkalan data demo (baris di bawah). | Peserta ujian, pada peranti ujian | Baris di bawah memberikan tempoh simpanan bagi setiap kunci. Rekod derma simulasi atau tajaan simulasi kekal dalam pangkalan data demo sehingga fasilitator menetapkan semula data demo selepas sesi. |
| Keutamaan pelayar prototaip: tema, teks lebih besar, paparan ringkas dan gerakan dikurangkan | Prototaip menggunakan pilihan peserta ujian | localStorage pelayar pada peranti ujian, kunci `pawkind-theme`, `pawkind-text-size`, `pawkind-view` dan `pawkind-motion`. Prototaip tidak menghantarnya ke pelayan. | Peserta ujian, pada peranti ujian | Penetapan semula data demo tidak memadamkannya. Fasilitator memadamkannya pada akhir sesi, jika peserta ujian bersetuju. Jika tidak, ia kekal sehingga peserta ujian memadamkannya atau mengosongkan data pelayar. |
| Bahasa prototaip (`en` atau `ms`) | Prototaip memaparkan bahasa yang dipilih oleh peserta ujian | URL (`/en` atau `/ms`) dan kuki sesi `NEXT_LOCALE` pelayar pada peranti ujian. Pelayar menghantar kedua-duanya ke pelayan prototaip bersama setiap permintaan. | Peserta ujian pada peranti ujian, dan pelayan prototaip apabila ia menerima permintaan | Pelayan prototaip tidak menyimpan bahasa. Pelayar memadamkan kuki apabila pelayar ditutup. |
| Haiwan yang diikuti oleh peserta ujian dalam prototaip: hanya id haiwan, contohnya `milo` | Resit menunjukkan sama ada peserta ujian mengikuti haiwan itu, juga selepas muat semula | localStorage pelayar pada peranti ujian, kunci `pawkind-follows`. Prototaip tidak menghantarnya ke pelayan. Tiada nama, tiada butiran hubungan. | Peserta ujian, pada peranti ujian | Penetapan semula data demo tidak memadamkannya. Fasilitator memadamkannya pada akhir sesi, jika peserta ujian bersetuju. Jika tidak, ia kekal sehingga peserta ujian memadamkannya atau mengosongkan data pelayar. |
| Tajaan simulasi prototaip: rujukan, jumlah, kempen yang dipilih dengan bahagian setiap kempen, dan tarikh | Prototaip memaparkan pengesahan dan papan pemuka penaja selepas tajaan simulasi, juga selepas muat semula | sessionStorage tab pelayar pada peranti ujian, kunci `pawkind-sponsorships`. URL pengesahan menghantar rujukan, dan URL semakan menghantar kempen yang dipilih, jumlah dan kunci rawak ke pelayan prototaip. Butang Sahkan merekodkan jumlah, kempen, tarikh dan kunci itu dalam pangkalan data demo. Tiada nama syarikat, tiada butiran hubungan dan tiada data kad. | Peserta ujian, pada peranti ujian, dan pelayan prototaip apabila ia menerima permintaan | Pelayar memadamkan kunci itu apabila tab ditutup. Rekod kekal dalam pangkalan data demo sehingga fasilitator menetapkan semula data demo selepas sesi. Rekod itu tiada data peribadi dan tidak dikaitkan dengan anda. |
| Resit derma simulasi prototaip: rujukan resit, kempen, jumlah dan tarikh | Prototaip memaparkan resit selepas derma simulasi, juga selepas muat semula | sessionStorage tab pelayar pada peranti ujian, kunci `pawkind-receipts`. URL resit menghantar rujukan resit ke pelayan prototaip. Butang Sahkan merekodkan kempen, jumlah, tarikh dan kunci rawak dalam pangkalan data demo, dan jumlah terkumpul kempen bertambah. Tiada nama, tiada butiran hubungan dan tiada data kad. | Peserta ujian, pada peranti ujian, dan pelayan prototaip. Setiap pengguna prototaip melihat jumlah itu dalam jumlah terkumpul kempen, dan bagi kempen pusat perlindungan demo juga dalam senarai dermanya. | Pelayar memadamkan kunci itu apabila tab ditutup. Rekod kekal dalam pangkalan data demo sehingga fasilitator menetapkan semula data demo selepas sesi. Rekod itu tiada data peribadi dan tidak dikaitkan dengan anda. |
| Kempen demo dan berita demo pusat perlindungan demo: nama haiwan, jenis, umur, keperluan rawatan, sasaran dana, nama fail bukti, salinan kecil foto, teks kempen, teks berita dengan kempen, tarikh dan foto kecil pilihannya, status (Draf, Menunggu semakan, Diterbitkan atau Ditolak) dan sebab moderator demo bagi item yang ditolak | Papan pemuka pusat perlindungan demo, moderator demo dan halaman kempen memaparkan data demo yang sama dalam setiap tab pelayar, juga selepas muat semula | localStorage pelayar pada peranti ujian, kunci `pawkind-demo`. Fail bukti itu sendiri kekal dalam memori halaman sehingga disimpan, dan hanya namanya disimpan. Prototaip tidak sekali-kali menghantar data demo ke pelayan. Untuk mencadangkan kucing atau anjing, borang kempen baharu menghantar salinan JPEG kecil foto itu ke pelayan prototaip setiap kali ia meminta cadangan; pelayan tidak menyimpan foto itu. Tiada nama atau butiran hubungan seseorang. | Peserta ujian, pada peranti ujian | Pelayan prototaip tidak menyimpannya. Data itu kekal dalam pelayar selepas tab ditutup. Selepas sesi, fasilitator menekan "Set semula demo" pada papan pemuka pusat perlindungan demo, yang memadamkan kunci `pawkind-demo`. [Langkah pemadaman](../task-scripts.md#remove-the-browser-preferences) juga memadamkannya. |
| Teks yang anda taip dalam draf, sebelum simpanan automatik menyimpannya | Muat semula sejurus selepas satu kekunci ditekan, atau selepas simpanan gagal, mengekalkan teks itu | sessionStorage tab pelayar pada peranti ujian, kunci `pawkind-draft-copy-{id}`. Kunci itu juga menyimpan bahasa teks itu. Selepas anda mengubah teks dalam langkah 3 kempen baharu, kunci itu juga menyimpan bilangan perubahan teks, supaya muat semula menemukan teks yang terbaharu. Draf demo yang telah disimpan tiada salinan. | Peserta ujian, pada peranti ujian | Pelayar memadamkan kunci itu apabila tab ditutup. |
| Kempen demo baharu terakhir yang tidak dapat disimpan oleh pelayar, contohnya kerana storannya penuh: id kempen rawak, nama haiwan, jenis, umur, keperluan rawatan, sasaran dana, nama dan jenis fail bukti, salinan kecil foto, cincangan SHA-256 fail foto itu jika pelayar boleh mengiranya, teks kempen, bilangan perubahan teks selepas anda mengubah teks dalam langkah 3, dan bahasa (`en` atau `ms`) fakta dan teks itu | Muat semula membuka langkah 3 semula dengan foto, fakta dan teks yang sama | sessionStorage tab pelayar pada peranti ujian, kunci `pawkind-demo-unsaved`. Pelayar menyimpan bilangan perubahan teks untuk menemukan teks yang terbaharu selepas muat semula. Prototaip tidak menghantarnya ke pelayan. | Peserta ujian, pada peranti ujian | Prototaip memadamkan kunci itu selepas kempen itu berjaya disimpan. "Set semula demo" memadamkan kunci itu dan salinan teksnya dalam tab tempat fasilitator menekannya. Jika tidak, pelayar memadamkan kunci itu apabila tab ditutup. |
| Id sesi tanpa nama bagi tab pelayar: uuid rawak | Semakan bot mengumpulkan peristiwa satu tab | sessionStorage tab pelayar pada peranti ujian, kunci `pawkind-visit`. Pelayar menghantarnya ke pelayan prototaip dengan setiap derma, klik dan kongsi. Id itu tidak dikaitkan dengan anda, akaun atau peranti. | Peserta ujian, pada peranti ujian, dan pelayan prototaip | Pelayar memadamkan kunci itu apabila tab ditutup. |
| Log peristiwa tanpa nama: id sesi, jenis (derma, klik atau kongsi), masa, kempen, jumlah derma, kelas pelayar (pelayar, automasi atau tidak diketahui) dan cincangan bergaram alamat IP | Semakan bot menandakan sesi untuk moderator | Pangkalan data demo. Tiada alamat IP yang jelas, tiada nama penuh pelayar, tiada nama dan tiada butiran hubungan. | Pasukan | Proses automatik harian memadamkan peristiwa itu selepas peristiwa itu berusia 30 hari. Biasanya, ini berlaku tidak lewat daripada 31 hari selepas peristiwa itu. Jika proses harian gagal, proses berikutnya yang berjaya akan memadamkan setiap peristiwa yang berusia lebih daripada 30 hari pada masa itu. Log itu tiada data peribadi dan tidak dikaitkan dengan anda. |
| Dapatan tanpa nama: halangan, kadar penyiapan, saiz sampel, petikan dengan persetujuan | Untuk membetulkan reka bentuk dan melaporkan hasil | `docs/` dalam repo awam | Semua orang | Disimpan |

**Data yang kami tidak pernah kumpul:** umur, kecacatan, kesihatan,
kewarganegaraan atau asal usul etnik, data kad atau bank sebenar, dan foto
peserta ujian.
