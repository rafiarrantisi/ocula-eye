import type { SceneDef } from './types.ts';

export const def: SceneDef = {
  id: 'phototransduction', group: 'physiology', animated: true,
  title: { id: 'Fototransduksi: cahaya membuat hiperpolarisasi', en: 'Phototransduction: light hyperpolarises' }, short: { id: 'Foto\u00adtransduksi', en: 'Photo\u00adtransduction' },
  objective: { id: 'Menjelaskan mengapa cahaya mengurangi pelepasan glutamat fotoreseptor.', en: 'Explain why light reduces photoreceptor glutamate release.' },
  question: { id: 'Cahaya membuat fotoreseptor depolarisasi atau hiperpolarisasi?', en: 'Does light depolarise or hyperpolarise photoreceptors?' },
  reveal: { id: 'Hiperpolarisasi: cGMP turun, kanal menutup, pelepasan glutamat berkurang.', en: 'Hyperpolarise: cGMP falls, channels close, glutamate release drops.' },
  misconception: { id: 'Fotoreseptor tidak "menyala" saat terkena cahaya; sinyalnya justru berkurang.', en: 'Photoreceptors do not "fire" in light; their output falls.' },
  representation: 'qualitative-animation', cue: { id: 'Skema kualitatif sel batang. Molekul diperbesar jauh dari ukuran aslinya, dan jumlah serta waktunya hanya ilustrasi.', en: 'Qualitative rod schematic. Molecules are drawn far larger than life; numbers and timing are illustrative.' },
  params: {},

  steps: [
    { id: 'dark-current', title: { id: 'Arus gelap', en: 'Dark current' }, body: { id: 'Dalam gelap cGMP tinggi, kanal terbuka, sel relatif terdepolarisasi (±−40 mV) dan melepas banyak glutamat.', en: 'In darkness cGMP is high, channels open, the cell is relatively depolarised (~−40 mV) and releases much glutamate.' }, claims: ['C-PHOTO-001'] },
    { id: 'photon', title: { id: 'Foton diserap', en: 'Photon absorbed' }, body: { id: 'Retinal berubah dari 11-cis ke all-trans dan mengaktifkan rodopsin.', en: 'Retinal isomerises from 11-cis to all-trans, activating rhodopsin.' }, claims: ['C-PHOTO-002'] },
    { id: 'cascade', title: { id: 'Kaskade', en: 'Cascade' }, body: { id: 'Transducin mengaktifkan fosfodiesterase.', en: 'Transducin activates phosphodiesterase.' }, claims: ['C-PHOTO-002'],
      prediction: { question: { id: 'Apa yang terjadi pada membran setelah ini?', en: 'What happens to the membrane next?' }, options: [{ id: 'Depolarisasi', en: 'Depolarises' }, { id: 'Hiperpolarisasi', en: 'Hyperpolarises' }], answer: 1, reveal: { id: 'Hiperpolarisasi: cGMP dihidrolisis sehingga kanal CNG menutup.', en: 'Hyperpolarises: cGMP is hydrolysed so CNG channels close.' } } },
    { id: 'hyperpolarise', title: { id: 'Kanal menutup', en: 'Channels close' }, body: { id: 'cGMP turun, sebagian kanal menutup, membran hiperpolarisasi.', en: 'cGMP falls, some channels close, the membrane hyperpolarises.' }, claims: ['C-PHOTO-001', 'C-PHOTO-002'] },
    { id: 'less-glutamate', title: { id: 'Glutamat berkurang', en: 'Less glutamate' }, body: { id: 'Kanal Ca²⁺ sinaptik lebih sedikit terbuka; pelepasan transmiter turun.', en: 'Fewer synaptic Ca²⁺ channels open; transmitter release falls.' }, claims: ['C-PHOTO-003'] },
  ],
};
export default def;
