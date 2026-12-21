# Matriks struktur atlas

Dihasilkan oleh `node scripts/validate-landmarks.mjs`. Semua struktur dapat dipilih, disembunyikan, diisolasi (tunggal/multi), dipotong bebas dengan cap, dan dipisah (exploded) di scene yang sama.

| ID | Nama | Grup | Konteks | Mesh | Exploded | Tampilan mikro tertaut | Klaim registry |
|---|---|---|---|---|---|---|---|
| conjunctiva | Konjungtiva | Selubung & orbita | orbita | 1 | vektor orbita | — | C-GLOBE-003 |
| tenon | Kapsul Tenon | Selubung & orbita | orbita | 1 | vektor orbita | — | — |
| orbital-fat | Lemak orbita | Selubung & orbita | orbita | 12 | vektor orbita | — | — |
| orbital-bone | Dinding orbita | Selubung & orbita | orbita | 4 | vektor orbita | — | — |
| rectus-superior | Rektus superior | Otot ekstraokular | orbita | 2 | vektor orbita | — | C-EOM-001, C-EOM-002, C-EOM-003 |
| rectus-inferior | Rektus inferior | Otot ekstraokular | orbita | 2 | vektor orbita | — | C-EOM-001, C-EOM-002, C-EOM-003 |
| rectus-medial | Rektus medial | Otot ekstraokular | orbita | 2 | vektor orbita | — | C-EOM-001, C-EOM-002, C-EOM-003 |
| rectus-lateral | Rektus lateral | Otot ekstraokular | orbita | 2 | vektor orbita | — | C-EOM-001, C-EOM-002, C-EOM-003 |
| oblique-superior | Oblik superior | Otot ekstraokular | orbita | 3 | vektor orbita | — | C-EOM-002, C-EOM-003 |
| oblique-inferior | Oblik inferior | Otot ekstraokular | orbita | 1 | vektor orbita | — | C-EOM-002, C-EOM-003 |
| levator | Levator palpebra | Kelopak | orbita | 1 | vektor orbita | — | C-EOM-002, C-EOM-003 |
| upper-lid | Kelopak atas | Kelopak | orbita | 2 | vektor orbita | — | — |
| lower-lid | Kelopak bawah | Kelopak | orbita | 2 | vektor orbita | — | — |
| lacrimal-gland | Kelenjar lakrimal | Sistem lakrimal | orbita | 8 | vektor orbita | — | C-ORBIT-001 |
| puncta | Puncta lakrimal | Sistem lakrimal | orbita | 2 | vektor orbita | — | C-ORBIT-001 |
| canaliculi | Kanalikuli lakrimal | Sistem lakrimal | orbita | 2 | vektor orbita | — | C-ORBIT-001 |
| lacrimal-sac | Sakus lakrimal | Sistem lakrimal | orbita | 1 | vektor orbita | — | C-ORBIT-001 |
| nasolacrimal | Duktus nasolakrimal | Sistem lakrimal | orbita | 1 | vektor orbita | — | C-ORBIT-001 |
| sclera | Sklera | Dinding bola mata | globe | 1 | -0.56× | — | C-GLOBE-001, C-GLOBE-002 |
| choroid | Koroid | Dinding bola mata | globe | 1 | -0.3× | — | C-GLOBE-002 |
| retina | Retina | Dinding bola mata | globe | 6 | 0× | retina | C-GLOBE-002, C-RETINA-001 |
| cornea | Kornea | Segmen anterior | globe | 2 | 2.03× | cornea | C-CORNEA-001, C-CORNEA-002, C-CORNEA-003, C-CORNEA-004, C-CORNEA-005, C-CORNEA-006, C-CORNEA-007, C-KC-001, C-FUCHS-001 |
| iris | Iris | Segmen anterior | globe | 5 | 1.58× | iris-ciliary | C-PACG-001, C-PACG-003 |
| lens | Lensa kristalin | Segmen anterior | globe | 27 | 1.14× | lens | C-LENS-001, C-CAT-001 |
| ciliary | Badan siliaris | Segmen anterior | globe | 3 | 0.64× | iris-ciliary | C-LENS-001 |
| zonules | Serabut zonula | Segmen anterior | globe | 1 | 0.88× | iris-ciliary | C-LENS-001 |
| anterior | Bilik anterior | Cairan & drainase | globe | 1 | 1.82× | angle | C-AQ-002 |
| posterior | Bilik posterior | Cairan & drainase | globe | 1 | 1.36× | — | — |
| trabecular | Trabecular meshwork | Cairan & drainase | globe | 1 | 1.58× | angle | C-AQ-002 |
| schlemm | Kanal Schlemm | Cairan & drainase | globe | 2 | 1.58× | angle | C-AQ-002 |
| vitreous | Badan vitreus | Segmen posterior | globe | 1 | 0.25× | retina | — |
| optic | Saraf optik | Segmen posterior | globe | 2 | -0.56× | onh | C-RETINA-001, C-VP-001 |
