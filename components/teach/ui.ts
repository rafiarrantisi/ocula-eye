import type { L10n } from './types';

export const GROUPS: Record<'optics' | 'physiology' | 'clinical' | 'neuro', L10n> = {
  optics: { id: 'Optik', en: 'Optics' },
  physiology: { id: 'Fisiologi', en: 'Physiology' },
  clinical: { id: 'Klinis', en: 'Clinical' },
  neuro: { id: 'Neuro', en: 'Neuro' },
};

const id = {
  skip: 'Langsung ke panggung', atlas: 'Atlas 3D', lectures: 'Kuliah', bookmarks: 'Bookmark', switchLang: 'Switch language to English',
  projector: 'Mode proyektor', steps: 'langkah', exitLecture: 'Keluar dari mode kuliah', addBookmark: 'Simpan tampilan ini', noBookmarks: 'Belum ada bookmark.',
  bookmarked: 'Tampilan disimpan', copied: 'Tautan disalin', topics: 'Topik', cueLabel: 'Jenis representasi', exitProjector: 'Keluar proyektor',
  controls: 'Kontrol mengajar', back: 'Sebelumnya', next: 'Berikutnya', play: 'Putar', pause: 'Jeda', reset: 'Kembali ke awal', predict: 'Prediksi',
  reveal: 'Tampilkan jawaban', hideLabels: 'Sembunyikan label', showLabels: 'Tampilkan label', sources: 'Sumber', notes: 'Catatan dosen', annotate: 'Anotasi',
  undo: 'Urungkan coretan', clear: 'Hapus semua coretan', share: 'Salin tautan scene', close: 'Tutup', objective: 'Tujuan', question: 'Pertanyaan',
  revealHead: 'Jawaban', misconception: 'Miskonsepsi umum',
  keys: 'Keyboard: ←/→ langkah · Spasi jeda · R awal · L label · S sumber · N catatan · A anotasi · Ctrl+Z urungkan · C hapus · P proyektor · B bookmark · Esc tutup',
};
type Strings = typeof id;
const en: Strings = {
  skip: 'Skip to stage', atlas: '3D atlas', lectures: 'Lectures', bookmarks: 'Bookmarks', switchLang: 'Ganti bahasa ke Indonesia',
  projector: 'Projector mode', steps: 'steps', exitLecture: 'Leave lecture mode', addBookmark: 'Save this view', noBookmarks: 'No bookmarks yet.',
  bookmarked: 'View saved', copied: 'Link copied', topics: 'Topics', cueLabel: 'Representation type', exitProjector: 'Exit projector',
  controls: 'Teaching controls', back: 'Back', next: 'Next', play: 'Play', pause: 'Pause', reset: 'Back to start', predict: 'Predict',
  reveal: 'Reveal answer', hideLabels: 'Hide labels', showLabels: 'Show labels', sources: 'Sources', notes: 'Speaker notes', annotate: 'Annotate',
  undo: 'Undo stroke', clear: 'Clear strokes', share: 'Copy scene link', close: 'Close', objective: 'Objective', question: 'Question',
  revealHead: 'Answer', misconception: 'Common misconception',
  keys: 'Keyboard: ←/→ steps · Space pause · R start · L labels · S sources · N notes · A annotate · Ctrl+Z undo · C clear · P projector · B bookmark · Esc close',
};
export const UI: Record<'id' | 'en', Strings> = { id, en };
