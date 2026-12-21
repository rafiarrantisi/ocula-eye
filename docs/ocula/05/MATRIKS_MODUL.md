# Matriks modul terintegrasi (kandidat Tahap 05)

Semua scene memakai satu sistem presentasi (`components/teach/TeachApp.tsx`): langkah ←/→, jeda/putar, reset satu aksi (R), prediksi sebelum reveal, sembunyikan label + caption (L), Sumber (S), catatan dosen (N), anotasi + undo/hapus (A, Ctrl+Z, C), bookmark (B), bahasa ID/EN, proyektor + layar penuh (P, Esc), tautan scene (salin). Atlas 3D memakai kontrak serupa (URL `s/side/cam/cv/lang/panel`, Sumber, bahasa, proyeksi, reset).

| Modul | Route / scene | Representasi | Prediksi | Model murni + tes | Klaim |
|---|---|---|---|---|---|
| Atlas anatomi 3D | `/` | Geometri prosedural representatif | — (tur) | validate-eye, validate-landmarks, validate-exploration | C-CORNEA-*, C-GLOBE-*, C-EOM-*, C-LENS-001, C-RETINA-001, C-ORBIT-001 |
| Meja optik | `/ajar?scene=optics` | Model kuantitatif paraksial | 4 | eyeModel + hitung tangan independen | C-OPT-001..007 |
| Aqueous | `scene=aqueous-balance` | Model kuantitatif tunak | 1 | aqueous (Goldmann) | C-AQ-001..003, C-GLC-001, C-DRUG-001 |
| Film air mata | `scene=tear-film` | Animasi kualitatif | 1 | — (kualitatif) | C-TEAR-001..002 |
| Refleks pupil | `scene=pupil-reflex` | Skematik + model kualitatif | 4 | pupil (tabel kebenaran kiri/kanan) | C-PUPIL-001..003 |
| Fototransduksi | `scene=phototransduction` | Animasi kualitatif | 1 | — | C-PHOTO-001..003 |
| Sirkuit retina | `scene=retinal-circuit` | Skematik | 1 | — | C-RC-001..002 |
| Blok pupil (unggulan) | `scene=pupil-block` | Skematik + model kausal non-numerik | 3 | pupilBlock | C-PACG-001..003 |
| Patologi | `scene=pathology` | Sintetis/skematik berdampingan | 1 | — | C-GLC-002, C-PACG-004, C-CAT-001, C-DR-001, C-AMD-001, C-RD-001, C-KC-001, C-FUCHS-001 |
| Citra & periksa | `scene=imaging` | Fundus sintetis + potongan geometris (bukan OCT) | 1 | retinaThickness (lateralitas) | C-IMG-001, C-VF-001, C-RETINA-001 |
| Intervensi | `scene=interventions` | Konseptual | 1 | — | C-DRUG-001, C-PACG-003, C-CAT-002, C-FILT-001 |
| Jalur visual | `scene=visual-pathway` | Skematik rute serabut | 6 (kuis) | visualPathway (tabel independen kiri/kanan) | C-VP-001..003 |
| Motilitas | `scene=motility` | Skematik kualitatif | 2 | motility (ekspektasi per sisi) | C-MOT-001..004, C-EOM-003 |

## Tiga alur kuliah siap buka
| Kuliah | URL | Isi |
|---|---|---|
| Refraksi & akomodasi | `/ajar?lecture=refraksi&pos=0` | 6 langkah meja optik + refleks pupil 2 langkah (8) |
| Blok pupil | `/ajar?lecture=blok-pupil&pos=0` | 6 langkah unggulan + LPI + temuan PACG (8) |
| Jalur visual & pupil | `/ajar?lecture=jalur-visual&pos=0` | 7 langkah lesi + 5 langkah refleks pupil + 2 motilitas (14) |

**Fitur dibekukan** untuk QA Tahap 06: tidak ada scene atau penyakit baru.
