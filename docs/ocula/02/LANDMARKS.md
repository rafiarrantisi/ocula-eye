# Audit landmark — model makro

Dihasilkan oleh `node scripts/validate-landmarks.mjs`; jangan edit manual. Koordinat: +X anterior, +Y superior, +Z temporal (mata kanan), 12 mm per unit; mata kiri = cermin Z.

| Cek | Struktur | Landmark | Terukur | Harapan | Klaim | Deviasi artistik | Status |
|---|---|---|---|---|---|---|---|
| globe-diameter | sclera | Diameter vertikal sklera | 23.5 mm | ≈25 mm (22–26 diterima) | C-GLOBE-001 | Bola sferis sederhana; asimetri antero-posterior tidak dimodelkan | lulus |
| coat-order | choroid | Urutan cangkang luar→dalam di ekuator | 11.76 > 11.38 > 11.07 mm | sklera > koroid > retina | C-GLOBE-002 | Ketebalan diperbesar (skematik) | lulus |
| lens-behind-iris | lens | Kutub anterior lensa vs bidang iris (x) | 0.670 < 0.695 | lensa di posterior iris | C-LENS-001 | — | lulus |
| disc-nasal | optic | Anchor diskus optik (z; +Z temporal mata kanan) | kanan z=-0.22, kiri z=0.22 | kanan z<0, kiri z>0 (nasal) | C-RETINA-001 | Lokasi skematik; jarak diskus–fovea tidak diukur | lulus |
| conjunctiva-spares-cornea | conjunctiva | Radius minimum konjungtiva di bidang limbus | 6.60 mm | ≥ limbus 6.35 mm | C-GLOBE-003 | Forniks dan konjungtiva palpebra disederhanakan | lulus |
| rectus-insertions | rectus-medial | Jarak insersi dari limbus (busur sklera) | 5.68 mm | 5.5 mm ±0,5 | C-EOM-001 | Insersi digambar sebagai titik tengah tendon | lulus |
| rectus-insertions | rectus-inferior | Jarak insersi dari limbus (busur sklera) | 6.63 mm | 6.5 mm ±0,5 | C-EOM-001 | Insersi digambar sebagai titik tengah tendon | lulus |
| rectus-insertions | rectus-lateral | Jarak insersi dari limbus (busur sklera) | 7.16 mm | 6.9 mm ±0,5 | C-EOM-001 | Insersi digambar sebagai titik tengah tendon | lulus |
| rectus-insertions | rectus-superior | Jarak insersi dari limbus (busur sklera) | 8.06 mm | 7.7 mm ±0,5 | C-EOM-001 | Insersi digambar sebagai titik tengah tendon | lulus |
| rectus-insertions | rectus-* | Urutan spiral Tillaux | rectus-medial < rectus-inferior < rectus-lateral < rectus-superior | medial < inferior < lateral < superior | C-EOM-001 | — | lulus |
| cornea-cct | cornea | Ketebalan kornea sentral | 0.535 mm | 0,473–0,597 mm | C-CORNEA-007 | Meruncing ke nol di limbus (penyederhanaan) | lulus |
| side-mirror | semua | Anchor kiri = cermin Z anchor kanan | deviasi maks 0.0e+0 | < 1e-9 | — | — | lulus |
