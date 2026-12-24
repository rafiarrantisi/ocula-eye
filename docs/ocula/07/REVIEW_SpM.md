# Lembar review dokter spesialis mata (SpM)

Dibuat otomatis dari scene dan registry bukti v0.6.0 oleh `npx vite-node scripts/qa/review-sheet.ts`. **Kolom temuan, keputusan, dan tanggal sengaja kosong**: belum ada review ahli. Pemeriksaan teknis dan pemeriksaan sumber oleh tim pengembang bukan validasi klinis.

## Cara mereview

1. Buka tautan pada kolom *link* (panel **Referensi** ikut terbuka). Tekan **N** untuk catatan pengajar.
2. Periksa relasi anatomis/mekanistik pada kolom *relasi_yang_diperiksa* terhadap gambar dan teks yang tampil.
3. Baca kolom *batas*: penyederhanaan yang disengaja dan celah sumber. Tandai bila batas itu menyesatkan untuk pengajaran.
4. Isi *temuan_dokter*, *keputusan* (setuju / setuju dengan perubahan / tolak), dan *tanggal* di `REVIEW_SpM.csv`.

## Prioritas review
- Pelajaran unggulan **Blok pupil** (6 langkah) dan kuliah **Jalur visual** (tabel lesi → defek).
- Ukuran geometri mata (klaim C-GEO-001 sampai C-GEO-006) dan arah otot ekstraokular.
- Morfologi dan distribusi lesi retinopati diabetik per derajat (klaim C-DR-003).
- Konvensi orientasi: lapang pandang dari sisi pasien, motilitas/pupil menghadap pasien, fundus OD tampilan pemeriksa.
- Gambar patologi sintetis dan potongan geometris (bukan OCT).

## Daftar scene (114 baris)

| Scene | Tautan | Sumber |
|---|---|---|
| Atlas 3D · Sklera | [buka](https://<domain-anda>/?s=sclera&panel=source&v=1) | Anatomy, Head and Neck, Eye |
| Atlas 3D · Koroid | [buka](https://<domain-anda>/?s=choroid&panel=source&v=1) | Anatomy, Head and Neck, Eye; Retinal Detachment |
| Atlas 3D · Retina | [buka](https://<domain-anda>/?s=retina&panel=source&v=1) | Anatomy, Head and Neck, Eye; Phototransduction. In: Neuroscience, 2nd edition |
| Atlas 3D · Kornea | [buka](https://<domain-anda>/?s=cornea&panel=source&v=1) | Anatomy, Head and Neck, Eye Cornea; Human corneal thickness and its impact on intraocular pressure measures: a review and meta-analysis approach; Keratoconus |
| Atlas 3D · Iris | [buka](https://<domain-anda>/?s=iris&panel=source&v=1) | Pupillary Light Reflex; Acute Angle-Closure Glaucoma |
| Atlas 3D · Lensa | [buka](https://<domain-anda>/?s=lens&panel=source&v=1) | Anatomy, Head and Neck, Eye; Physiology, Accommodation; Cataract |
| Atlas 3D · Badan siliaris | [buka](https://<domain-anda>/?s=ciliary&panel=source&v=1) | Physiology, Aqueous Humor Circulation; Physiology, Accommodation; Timolol; Carbonic Anhydrase Inhibitors; Latanoprost |
| Atlas 3D · Zonula | [buka](https://<domain-anda>/?s=zonules&panel=source&v=1) | Anatomy, Head and Neck, Eye; Physiology, Accommodation |
| Atlas 3D · Bilik anterior | [buka](https://<domain-anda>/?s=anterior&panel=source&v=1) | Physiology, Aqueous Humor Circulation; Open Angle Glaucoma; Acute Angle-Closure Glaucoma |
| Atlas 3D · Bilik posterior | [buka](https://<domain-anda>/?s=posterior&panel=source&v=1) | Physiology, Aqueous Humor Circulation; Open Angle Glaucoma; Acute Angle-Closure Glaucoma |
| Atlas 3D · Trabekular meshwork | [buka](https://<domain-anda>/?s=trabecular&panel=source&v=1) | Physiology, Aqueous Humor Circulation; Open Angle Glaucoma |
| Atlas 3D · Kanal Schlemm | [buka](https://<domain-anda>/?s=schlemm&panel=source&v=1) | Physiology, Aqueous Humor Circulation; Open Angle Glaucoma; Aqueous Humor Dynamics: A Review |
| Atlas 3D · Badan vitreus | [buka](https://<domain-anda>/?s=vitreous&panel=source&v=1) | Retinal Detachment |
| Atlas 3D · Saraf optik | [buka](https://<domain-anda>/?s=optic&panel=source&v=1) | Neuroanatomy, Visual Pathway; Open Angle Glaucoma |
| Atlas 3D · Rektus superior | [buka](https://<domain-anda>/?s=rectus-superior&panel=source&v=1) | Neuroanatomy, Cranial Nerve 3 (Oculomotor); Trochlear Nerve Palsy; Abducens Nerve Palsy; Anatomy, Head and Neck, Eye Extraocular Muscles |
| Atlas 3D · Rektus inferior | [buka](https://<domain-anda>/?s=rectus-inferior&panel=source&v=1) | Anatomy, Head and Neck, Eye Extraocular Muscles; Abducens Nerve Palsy; Neuroanatomy, Cranial Nerve 3 (Oculomotor); Trochlear Nerve Palsy |
| Atlas 3D · Rektus medial | [buka](https://<domain-anda>/?s=rectus-medial&panel=source&v=1) | Anatomy, Head and Neck, Eye Extraocular Muscles; Abducens Nerve Palsy; Neuroanatomy, Cranial Nerve 3 (Oculomotor); Trochlear Nerve Palsy |
| Atlas 3D · Rektus lateral | [buka](https://<domain-anda>/?s=rectus-lateral&panel=source&v=1) | Anatomy, Head and Neck, Eye Extraocular Muscles; Abducens Nerve Palsy; Neuroanatomy, Cranial Nerve 3 (Oculomotor); Trochlear Nerve Palsy |
| Atlas 3D · Oblik superior | [buka](https://<domain-anda>/?s=oblique-superior&panel=source&v=1) | Anatomy, Head and Neck, Eye Extraocular Muscles; Abducens Nerve Palsy; Neuroanatomy, Cranial Nerve 3 (Oculomotor); Trochlear Nerve Palsy |
| Atlas 3D · Oblik inferior | [buka](https://<domain-anda>/?s=oblique-inferior&panel=source&v=1) | Anatomy, Head and Neck, Eye Extraocular Muscles; Abducens Nerve Palsy; Neuroanatomy, Cranial Nerve 3 (Oculomotor); Trochlear Nerve Palsy |
| Atlas 3D · Levator palpebra | [buka](https://<domain-anda>/?s=levator&panel=source&v=1) | Anatomy, Head and Neck, Eye Extraocular Muscles; Abducens Nerve Palsy; Cranial Nerve III Palsy (Oculomotor Palsy) |
| Atlas 3D · Kelopak atas | [buka](https://<domain-anda>/?s=upper-lid&panel=source&v=1) | Biochemistry, Tear Film; Cranial Nerve III Palsy (Oculomotor Palsy) |
| Atlas 3D · Kelopak bawah | [buka](https://<domain-anda>/?s=lower-lid&panel=source&v=1) | Biochemistry, Tear Film; Anatomy, Head and Neck, Eye |
| Atlas 3D · Konjungtiva | [buka](https://<domain-anda>/?s=conjunctiva&panel=source&v=1) | Anatomy, Head and Neck, Eye; Biochemistry, Tear Film; Acute Angle-Closure Glaucoma |
| Atlas 3D · Kapsul Tenon | [buka](https://<domain-anda>/?s=tenon&panel=source&v=1) | Anatomy, Head and Neck, Eye |
| Atlas 3D · Lemak orbita | [buka](https://<domain-anda>/?s=orbital-fat&panel=source&v=1) | Anatomy, Head and Neck, Eye |
| Atlas 3D · Dinding orbita | [buka](https://<domain-anda>/?s=orbital-bone&panel=source&v=1) | Anatomy, Head and Neck, Eye |
| Atlas 3D · Kelenjar lakrimal | [buka](https://<domain-anda>/?s=lacrimal-gland&panel=source&v=1) | Anatomy, Head and Neck, Eye; Biochemistry, Tear Film |
| Atlas 3D · Punkta lakrimal | [buka](https://<domain-anda>/?s=puncta&panel=source&v=1) | Anatomy, Head and Neck, Eye |
| Atlas 3D · Kanalikuli lakrimal | [buka](https://<domain-anda>/?s=canaliculi&panel=source&v=1) | Anatomy, Head and Neck, Eye |
| Atlas 3D · Sakus lakrimal | [buka](https://<domain-anda>/?s=lacrimal-sac&panel=source&v=1) | Anatomy, Head and Neck, Eye |
| Atlas 3D · Duktus nasolakrimal | [buka](https://<domain-anda>/?s=nasolacrimal&panel=source&v=1) | Anatomy, Head and Neck, Eye |
| Meja optik: refraksi, akomodasi, koreksi · 1. Emetropia | [buka](https://<domain-anda>/ajar?scene=optics&step=0&drawer=source&v=1) | Schematic Eyes & Ametropia (Class 02 lecture slides) |
| Meja optik: refraksi, akomodasi, koreksi · 2. Miopia aksial | [buka](https://<domain-anda>/ajar?scene=optics&step=1&drawer=source&v=1) | Schematic Eyes & Ametropia (Class 02 lecture slides); Childhood Myopia and Ocular Development; Hyperopia |
| Meja optik: refraksi, akomodasi, koreksi · 3. Koreksi lensa minus | [buka](https://<domain-anda>/ajar?scene=optics&step=2&drawer=source&v=1) | Schematic Eyes & Ametropia (Class 02 lecture slides); Childhood Myopia and Ocular Development; Hyperopia |
| Meja optik: refraksi, akomodasi, koreksi · 4. Hiperopia aksial | [buka](https://<domain-anda>/ajar?scene=optics&step=3&drawer=source&v=1) | Schematic Eyes & Ametropia (Class 02 lecture slides); Childhood Myopia and Ocular Development; Hyperopia |
| Meja optik: refraksi, akomodasi, koreksi · 5. Hiperopia diatasi akomodasi | [buka](https://<domain-anda>/ajar?scene=optics&step=4&drawer=source&v=1) | Schematic Eyes & Ametropia (Class 02 lecture slides); Childhood Myopia and Ocular Development; Hyperopia; Physiology, Accommodation |
| Meja optik: refraksi, akomodasi, koreksi · 6. Objek dekat | [buka](https://<domain-anda>/ajar?scene=optics&step=5&drawer=source&v=1) | Schematic Eyes & Ametropia (Class 02 lecture slides); Physiology, Accommodation |
| Aqueous: produksi, aliran keluar, tekanan · 1. Jalur aqueous | [buka](https://<domain-anda>/ajar?scene=aqueous-balance&step=0&drawer=source&v=1) | Physiology, Aqueous Humor Circulation; Open Angle Glaucoma |
| Aqueous: produksi, aliran keluar, tekanan · 2. Resistensi trabekular naik | [buka](https://<domain-anda>/ajar?scene=aqueous-balance&step=1&drawer=source&v=1) | Aqueous Humor Dynamics: A Review; Open Angle Glaucoma |
| Aqueous: produksi, aliran keluar, tekanan · 3. Produksi diturunkan | [buka](https://<domain-anda>/ajar?scene=aqueous-balance&step=2&drawer=source&v=1) | Aqueous Humor Dynamics: A Review; Timolol; Carbonic Anhydrase Inhibitors; Latanoprost |
| Aqueous: produksi, aliran keluar, tekanan · 4. Aliran uveosklera dinaikkan | [buka](https://<domain-anda>/ajar?scene=aqueous-balance&step=3&drawer=source&v=1) | Aqueous Humor Dynamics: A Review; Timolol; Carbonic Anhydrase Inhibitors; Latanoprost |
| Film air mata: lapisan dan penguapan · 1. Tiga lapisan | [buka](https://<domain-anda>/ajar?scene=tear-film&step=0&drawer=source&v=1) | Biochemistry, Tear Film |
| Film air mata: lapisan dan penguapan · 2. Lipid dan penguapan | [buka](https://<domain-anda>/ajar?scene=tear-film&step=1&drawer=source&v=1) | Biochemistry, Tear Film |
| Film air mata: lapisan dan penguapan · 3. Ke mana air mata pergi | [buka](https://<domain-anda>/ajar?scene=tear-film&step=2&drawer=source&v=1) | Biochemistry, Tear Film; Anatomy, Head and Neck, Eye |
| Refleks cahaya pupil: langsung, konsensual, RAPD · 1. Gelap | [buka](https://<domain-anda>/ajar?scene=pupil-reflex&step=0&drawer=source&v=1) | Pupillary Light Reflex |
| Refleks cahaya pupil: langsung, konsensual, RAPD · 2. Langsung dan konsensual | [buka](https://<domain-anda>/ajar?scene=pupil-reflex&step=1&drawer=source&v=1) | Pupillary Light Reflex |
| Refleks cahaya pupil: langsung, konsensual, RAPD · 3. Lesi aferen total | [buka](https://<domain-anda>/ajar?scene=pupil-reflex&step=2&drawer=source&v=1) | Pupillary Light Reflex; Marcus Gunn Pupil |
| Refleks cahaya pupil: langsung, konsensual, RAPD · 4. Lesi eferen (CN III) | [buka](https://<domain-anda>/ajar?scene=pupil-reflex&step=3&drawer=source&v=1) | Pupillary Light Reflex; Cranial Nerve III Palsy (Oculomotor Palsy) |
| Refleks cahaya pupil: langsung, konsensual, RAPD · 5. Uji senter berayun (RAPD) | [buka](https://<domain-anda>/ajar?scene=pupil-reflex&step=4&drawer=source&v=1) | Marcus Gunn Pupil |
| Fototransduksi: cahaya membuat hiperpolarisasi · 1. Arus gelap | [buka](https://<domain-anda>/ajar?scene=phototransduction&step=0&drawer=source&v=1) | Phototransduction. In: Neuroscience, 2nd edition |
| Fototransduksi: cahaya membuat hiperpolarisasi · 2. Foton diserap | [buka](https://<domain-anda>/ajar?scene=phototransduction&step=1&drawer=source&v=1) | Phototransduction. In: Neuroscience, 2nd edition |
| Fototransduksi: cahaya membuat hiperpolarisasi · 3. Kaskade | [buka](https://<domain-anda>/ajar?scene=phototransduction&step=2&drawer=source&v=1) | Phototransduction. In: Neuroscience, 2nd edition |
| Fototransduksi: cahaya membuat hiperpolarisasi · 4. Kanal menutup | [buka](https://<domain-anda>/ajar?scene=phototransduction&step=3&drawer=source&v=1) | Phototransduction. In: Neuroscience, 2nd edition |
| Fototransduksi: cahaya membuat hiperpolarisasi · 5. Glutamat berkurang | [buka](https://<domain-anda>/ajar?scene=phototransduction&step=4&drawer=source&v=1) | Phototransduction. In: Neuroscience, 2nd edition; Neuroanatomy, Retina |
| Sirkuit retina: jalur vertikal dan lateral · 1. Jalur vertikal | [buka](https://<domain-anda>/ajar?scene=retinal-circuit&step=0&drawer=source&v=1) | Neuroanatomy, Retina |
| Sirkuit retina: jalur vertikal dan lateral · 2. Jalur lateral | [buka](https://<domain-anda>/ajar?scene=retinal-circuit&step=1&drawer=source&v=1) | Neuroanatomy, Retina |
| Sirkuit retina: jalur vertikal dan lateral · 3. ON dan OFF | [buka](https://<domain-anda>/ajar?scene=retinal-circuit&step=2&drawer=source&v=1) | Neuroanatomy, Retina |
| Mekanisme retinopati diabetik · 1. Sawar darah–retina utuh | [buka](https://<domain-anda>/ajar?scene=dr-mechanism&step=0&drawer=source&v=1) | Diabetic Retinopathy; Plastic roles of pericytes in the blood-retinal barrier; Diabetic retinopathy: epidemiology, risk factors, mechanisms, clinical features, diagnosis and management |
| Mekanisme retinopati diabetik · 2. Kebocoran | [buka](https://<domain-anda>/ajar?scene=dr-mechanism&step=1&drawer=source&v=1) | Diabetic Retinopathy; Plastic roles of pericytes in the blood-retinal barrier; Diabetic retinopathy: epidemiology, risk factors, mechanisms, clinical features, diagnosis and management |
| Mekanisme retinopati diabetik · 3. Kapiler tidak lagi dialiri | [buka](https://<domain-anda>/ajar?scene=dr-mechanism&step=2&drawer=source&v=1) | Diabetic Retinopathy |
| Mekanisme retinopati diabetik · 4. Iskemia memicu pembuluh baru | [buka](https://<domain-anda>/ajar?scene=dr-mechanism&step=3&drawer=source&v=1) | Diabetic Retinopathy; Plastic roles of pericytes in the blood-retinal barrier; Diabetic retinopathy: epidemiology, risk factors, mechanisms, clinical features, diagnosis and management |
| Mekanisme retinopati diabetik · 5. Kebocoran dan iskemia bersamaan | [buka](https://<domain-anda>/ajar?scene=dr-mechanism&step=4&drawer=source&v=1) | Diabetic Retinopathy |
| Blok pupil: dari aliran normal ke sudut tertutup · 1. Orientasi: dari bola mata ke potongan | [buka](https://<domain-anda>/ajar?scene=pupil-block&step=0&drawer=source&v=1) | Physiology, Aqueous Humor Circulation; Open Angle Glaucoma; Anatomy, Head and Neck, Eye; Physiology, Accommodation |
| Blok pupil: dari aliran normal ke sudut tertutup · 2. Jalur aqueous normal | [buka](https://<domain-anda>/ajar?scene=pupil-block&step=1&drawer=source&v=1) | Physiology, Aqueous Humor Circulation; Open Angle Glaucoma |
| Blok pupil: dari aliran normal ke sudut tertutup · 3. Blok pupil relatif | [buka](https://<domain-anda>/ajar?scene=pupil-block&step=2&drawer=source&v=1) | Acute Angle-Closure Glaucoma |
| Blok pupil: dari aliran normal ke sudut tertutup · 4. Normal dan iris bombé | [buka](https://<domain-anda>/ajar?scene=pupil-block&step=3&drawer=source&v=1) | Acute Angle-Closure Glaucoma |
| Blok pupil: dari aliran normal ke sudut tertutup · 5. Prinsip iridotomi perifer | [buka](https://<domain-anda>/ajar?scene=pupil-block&step=4&drawer=source&v=1) | Acute Angle-Closure Glaucoma |
| Blok pupil: dari aliran normal ke sudut tertutup · 6. Kembali ke baseline | [buka](https://<domain-anda>/ajar?scene=pupil-block&step=5&drawer=source&v=1) | Acute Angle-Closure Glaucoma |
| Patologi: normal dan patologis berdampingan · 1. Glaukoma sudut terbuka | [buka](https://<domain-anda>/ajar?scene=pathology&step=0&drawer=source&v=1) | Open Angle Glaucoma |
| Patologi: normal dan patologis berdampingan · 2. Glaukoma sudut tertutup (blok pupil) | [buka](https://<domain-anda>/ajar?scene=pathology&step=1&drawer=source&v=1) | Acute Angle-Closure Glaucoma |
| Patologi: normal dan patologis berdampingan · 3. Katarak | [buka](https://<domain-anda>/ajar?scene=pathology&step=2&drawer=source&v=1) | Cataract |
| Patologi: normal dan patologis berdampingan · 4. Retinopati diabetik | [buka](https://<domain-anda>/ajar?scene=pathology&step=3&drawer=source&v=1) | Diabetic Retinopathy; Comparing the International Clinical Diabetic Retinopathy (ICDR) severity scale; Diabetic retinopathy: epidemiology, risk factors, mechanisms, clinical features, diagnosis and management |
| Patologi: normal dan patologis berdampingan · 5. Degenerasi makula terkait usia | [buka](https://<domain-anda>/ajar?scene=pathology&step=4&drawer=source&v=1) | Macular Degeneration |
| Patologi: normal dan patologis berdampingan · 6. Ablasio retina | [buka](https://<domain-anda>/ajar?scene=pathology&step=5&drawer=source&v=1) | Retinal Detachment |
| Patologi: normal dan patologis berdampingan · 7. Penyakit kornea representatif | [buka](https://<domain-anda>/ajar?scene=pathology&step=6&drawer=source&v=1) | Keratoconus; Anatomy, Head and Neck, Eye Cornea |
| Pemeriksaan dan citra: fundus, potongan, lapang pandang · 1. Garis pindai melalui makula dan diskus | [buka](https://<domain-anda>/ajar?scene=imaging&step=0&drawer=source&v=1) | Anatomy, Head and Neck, Eye; Optical Coherence Tomography |
| Pemeriksaan dan citra: fundus, potongan, lapang pandang · 2. Prinsip OCT | [buka](https://<domain-anda>/ajar?scene=imaging&step=1&drawer=source&v=1) | Optical Coherence Tomography |
| Pemeriksaan dan citra: fundus, potongan, lapang pandang · 3. Lapang pandang dan bintik buta | [buka](https://<domain-anda>/ajar?scene=imaging&step=2&drawer=source&v=1) | Humphrey Visual Field; Anatomy, Head and Neck, Eye |
| Prinsip intervensi (konseptual) · 1. Kelas obat dan jaringan target | [buka](https://<domain-anda>/ajar?scene=interventions&step=0&drawer=source&v=1) | Timolol; Carbonic Anhydrase Inhibitors; Latanoprost; Aqueous Humor Dynamics: A Review |
| Prinsip intervensi (konseptual) · 2. Iridotomi perifer (prinsip) | [buka](https://<domain-anda>/ajar?scene=interventions&step=1&drawer=source&v=1) | Acute Angle-Closure Glaucoma |
| Prinsip intervensi (konseptual) · 3. Ekstraksi katarak dengan IOL (prinsip) | [buka](https://<domain-anda>/ajar?scene=interventions&step=2&drawer=source&v=1) | Phacoemulsification |
| Prinsip intervensi (konseptual) · 4. Bedah filtrasi (prinsip) | [buka](https://<domain-anda>/ajar?scene=interventions&step=3&drawer=source&v=1) | Minimally Invasive Glaucoma Surgery |
| Jalur visual: lokasi lesi dan pola lapang pandang · 1. Konvensi dan persilangan | [buka](https://<domain-anda>/ajar?scene=visual-pathway&step=0&drawer=source&v=1) | Neuroanatomy, Visual Pathway |
| Jalur visual: lokasi lesi dan pola lapang pandang · 2. Lesi misteri 1 | [buka](https://<domain-anda>/ajar?scene=visual-pathway&step=1&drawer=source&v=1) | Neuroanatomy, Visual Pathway |
| Jalur visual: lokasi lesi dan pola lapang pandang · 3. Lesi misteri 2 | [buka](https://<domain-anda>/ajar?scene=visual-pathway&step=2&drawer=source&v=1) | Neuroanatomy, Visual Pathway; Neuroanatomy, Bitemporal Hemianopsia |
| Jalur visual: lokasi lesi dan pola lapang pandang · 4. Lesi misteri 3 | [buka](https://<domain-anda>/ajar?scene=visual-pathway&step=3&drawer=source&v=1) | Neuroanatomy, Visual Pathway |
| Jalur visual: lokasi lesi dan pola lapang pandang · 5. Lesi misteri 4 | [buka](https://<domain-anda>/ajar?scene=visual-pathway&step=4&drawer=source&v=1) | Neuroanatomy, Visual Pathway |
| Jalur visual: lokasi lesi dan pola lapang pandang · 6. Lesi misteri 5 | [buka](https://<domain-anda>/ajar?scene=visual-pathway&step=5&drawer=source&v=1) | Neuroanatomy, Visual Pathway |
| Jalur visual: lokasi lesi dan pola lapang pandang · 7. Lesi misteri 6 | [buka](https://<domain-anda>/ajar?scene=visual-pathway&step=6&drawer=source&v=1) | Neuroanatomy, Visual Pathway |
| Motilitas: sembilan arah pandang dan palsi saraf · 1. Sembilan arah pandang | [buka](https://<domain-anda>/ajar?scene=motility&step=0&drawer=source&v=1) | Anatomy, Head and Neck, Eye Extraocular Muscles; Neuroanatomy, Cranial Nerve 3 (Oculomotor); Trochlear Nerve Palsy; Abducens Nerve Palsy |
| Motilitas: sembilan arah pandang dan palsi saraf · 2. Palsi CN VI kanan | [buka](https://<domain-anda>/ajar?scene=motility&step=1&drawer=source&v=1) | Abducens Nerve Palsy; Anatomy, Head and Neck, Eye Extraocular Muscles |
| Motilitas: sembilan arah pandang dan palsi saraf · 3. Palsi CN III kanan | [buka](https://<domain-anda>/ajar?scene=motility&step=2&drawer=source&v=1) | Cranial Nerve III Palsy (Oculomotor Palsy) |
| Motilitas: sembilan arah pandang dan palsi saraf · 4. Palsi CN IV kanan | [buka](https://<domain-anda>/ajar?scene=motility&step=3&drawer=source&v=1) | Trochlear Nerve Palsy; Neuroanatomy, Cranial Nerve 3 (Oculomotor); Abducens Nerve Palsy |
| Motilitas: sembilan arah pandang dan palsi saraf · 5. Sisi kiri: cermin | [buka](https://<domain-anda>/ajar?scene=motility&step=4&drawer=source&v=1) | Trochlear Nerve Palsy |
| Lima lapis kornea · 1. Lima lapis | [buka](https://<domain-anda>/ajar?scene=micro-cornea&step=0&drawer=source&v=1) | Anatomy, Head and Neck, Eye Cornea |
| Lima lapis kornea · 2. Epitel | [buka](https://<domain-anda>/ajar?scene=micro-cornea&step=1&drawer=source&v=1) | Anatomy, Head and Neck, Eye Cornea; Clinical anatomy: cornea and ocular surface; The Impact of Small Incision Lenticule Extraction on the Biomechanical Properties of the Cornea: A Review |
| Lima lapis kornea · 3. Stroma | [buka](https://<domain-anda>/ajar?scene=micro-cornea&step=2&drawer=source&v=1) | Anatomy, Head and Neck, Eye Cornea; Clinical anatomy: cornea and ocular surface; The Impact of Small Incision Lenticule Extraction on the Biomechanical Properties of the Cornea: A Review |
| Lima lapis kornea · 4. Endotel dan pompanya | [buka](https://<domain-anda>/ajar?scene=micro-cornea&step=3&drawer=source&v=1) | Anatomy, Head and Neck, Eye Cornea |
| Sudut bilik mata · 1. Urutan struktur | [buka](https://<domain-anda>/ajar?scene=micro-angle&step=0&drawer=source&v=1) | Ultrastructural characteristics of the trabecular meshwork in primary open-angle glaucoma versus chronic angle-closure glaucoma: a comparative study; Physiology, Aqueous Humor Circulation; Open Angle Glaucoma |
| Sudut bilik mata · 2. Jalur keluar konvensional | [buka](https://<domain-anda>/ajar?scene=micro-angle&step=1&drawer=source&v=1) | Physiology, Aqueous Humor Circulation; Open Angle Glaucoma; Ultrastructural characteristics of the trabecular meshwork in primary open-angle glaucoma versus chronic angle-closure glaucoma: a comparative study |
| Sudut bilik mata · 3. Tempat hambatan utama | [buka](https://<domain-anda>/ajar?scene=micro-angle&step=2&drawer=source&v=1) | Open Angle Glaucoma; Ultrastructural characteristics of the trabecular meshwork in primary open-angle glaucoma versus chronic angle-closure glaucoma: a comparative study |
| Iris dan badan siliaris · 1. Otot iris | [buka](https://<domain-anda>/ajar?scene=micro-ciliary&step=0&drawer=source&v=1) | The diagnostic significance of pupillary reflex pathways: insights from classical examination and advanced pupillometry; Cranial Nerve III Palsy (Oculomotor Palsy) |
| Iris dan badan siliaris · 2. Prosesus siliaris | [buka](https://<domain-anda>/ajar?scene=micro-ciliary&step=1&drawer=source&v=1) | Physiology, Aqueous Humor Circulation; A Morphometric Study of the Pars Plana of the Ciliary Body in Human Cadaver Eyes |
| Iris dan badan siliaris · 3. Otot siliaris | [buka](https://<domain-anda>/ajar?scene=micro-ciliary&step=2&drawer=source&v=1) | Physiology, Accommodation; A Morphometric Study of the Pars Plana of the Ciliary Body in Human Cadaver Eyes |
| Struktur lensa · 1. Kapsul, korteks, nukleus | [buka](https://<domain-anda>/ajar?scene=micro-lens&step=0&drawer=source&v=1) | Anatomy, Head and Neck, Eye; Physiology, Accommodation; Tissue, cellular, and molecular level determinants for eye lens stiffness and elasticity |
| Struktur lensa · 2. Serabut dan sutura | [buka](https://<domain-anda>/ajar?scene=micro-lens&step=1&drawer=source&v=1) | Tissue, cellular, and molecular level determinants for eye lens stiffness and elasticity |
| Struktur lensa · 3. Perubahan bentuk saat akomodasi | [buka](https://<domain-anda>/ajar?scene=micro-lens&step=2&drawer=source&v=1) | Physiology, Accommodation; The relationships between lens diameter and ocular biometric parameters: an ultrasound biomicroscopy-based study; Accommodating version of a schematic eye for emmetropia and myopia |
| Lapisan retina · 1. Sepuluh lapis | [buka](https://<domain-anda>/ajar?scene=micro-retina&step=0&drawer=source&v=1) | The Retina: A Window into the Brain; Patterning and Development of Photoreceptors in the Human Retina; Anatomy, Head and Neck, Eye |
| Lapisan retina · 2. Lapis inti dan lapis sinaps | [buka](https://<domain-anda>/ajar?scene=micro-retina&step=1&drawer=source&v=1) | The Retina: A Window into the Brain; Patterning and Development of Photoreceptors in the Human Retina; Neuroanatomy, Retina |
| Lapisan retina · 3. Lekuk fovea | [buka](https://<domain-anda>/ajar?scene=micro-retina&step=2&drawer=source&v=1) | Anatomy, Head and Neck, Eye; The Retina: A Window into the Brain; Patterning and Development of Photoreceptors in the Human Retina |
| Kepala saraf optik · 1. Akson berbelok keluar | [buka](https://<domain-anda>/ajar?scene=micro-onh&step=0&drawer=source&v=1) | Anatomy, Head and Neck, Eye; Unfolding the enigma of lamina cribrosa morphometry and its association with glaucoma |
| Kepala saraf optik · 2. Lamina kribrosa | [buka](https://<domain-anda>/ajar?scene=micro-onh&step=1&drawer=source&v=1) | Unfolding the enigma of lamina cribrosa morphometry and its association with glaucoma |
| Kepala saraf optik · 3. Cupping pada glaukoma | [buka](https://<domain-anda>/ajar?scene=micro-onh&step=2&drawer=source&v=1) | Open Angle Glaucoma; Unfolding the enigma of lamina cribrosa morphometry and its association with glaucoma |
