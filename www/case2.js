'use strict';

(function () {
  const CASE_ID = 'silent-genome';
  const STORAGE_KEY = 'lumocase_case2_progress_v1';
  const INSTALLATION_KEY = 'lumocase_case2_installation_v1';
  const STAGE_COUNT = 6;

  const stages = [
    {
      title: 'THE MISSING RECORD',
      subtitle: 'Hilangnya Buku Catatan Penelitian',
      question: 'Apa saja kejanggalan yang ditemukan dalam catatan penelitian, dan informasi apa yang dapat digunakan untuk menyusun dugaan awal?',
      evidence: [
        ['Daftar spesimen', 'Label wadah P-14 dan P-18 tidak cocok dengan nomor dalam lembar pengamatan. Ada catatan pemindahan tanpa paraf saksi.'],
        ['Buku akses ruang penyimpanan', 'Tiga akses internal tercatat pada minggu terakhir: Mikhail Varynsky, Anastasia Varynskaya, dan Elena Vasiliev. Nama terakhir di log bukan bukti siapa yang mengubah isi arsip.'],
        ['Catatan hasil eksperimen', 'Tanggal pada dua halaman berurutan berbeda urutan. Data pengamatan tanaman kacang ercis juga tidak sama dengan angka di laporan resmi.'],
        ['Surat-menyurat', 'Mikhail dan Dimitri Belov bertukar surat tentang jadwal pengumuman hasil penelitian; satu salinan meminta ringkasan hasil sebelum publikasi.']
      ]
    },
    {
      title: 'THE BLOOD GROUP CLUE',
      subtitle: 'Bukti Biologis di Ruang Penelitian',
      question: 'Apa yang dapat dan tidak dapat disimpulkan dari hasil pemeriksaan golongan darah tersebut?',
      evidence: [
        ['Catatan pemeriksaan ABO', 'Elena: golongan O, genotipe ii. Mikhail: golongan A, genotipe Iᴬi. Dimitri: golongan B, genotipe Iᴮi.'],
        ['Sampel biologis tak dikenal', 'Satu sampel dari meja kerja menunjukkan golongan AB. Fenotipe AB memiliki alel Iᴬ dan Iᴮ.'],
        ['Batas pemeriksaan', 'Sampel AB tidak cocok dengan golongan Elena maupun Mikhail, tetapi pemeriksaan golongan darah tidak dapat membuktikan siapa pemiliknya. Kontaminasi, sampel lain, dan rantai penyimpanan tetap perlu diperiksa.']
      ]
    },
    {
      title: 'THE MENDELIAN PATTERN',
      subtitle: 'Spesimen yang Tidak Sesuai',
      question: 'Apakah data hasil pengamatan sesuai dengan pola pewarisan dihibrid yang tercatat? Apa kemungkinan penyebab perbedaannya?',
      evidence: [
        ['Persilangan yang tercatat', 'Bentuk biji bulat dominan (R), keriput resesif (r), kuning dominan (Y), hijau resesif (y). Persilangan tertulis: RrYy × RrYy.'],
        ['Rasio harapan', 'Untuk persilangan dihibrid dengan asortasi bebas dan dominansi penuh, rasio fenotipe harapan adalah 9:3:3:1.'],
        ['Lembar pengamatan', 'Dari 180 tanaman, catatan menyebut 62 bulat-kuning, 45 bulat-hijau, 41 keriput-kuning, dan 32 keriput-hijau. Angka ini berbeda dari perkiraan 9:3:3:1, tetapi variasi sampel, kesalahan label, dan metode pencatatan juga perlu dipertimbangkan.']
      ]
    },
    {
      title: 'THE HIDDEN TRAIT',
      subtitle: 'Pola Pewarisan yang Disembunyikan',
      question: 'Bagaimana pola pewarisan terpaut kromosom seks dapat menjelaskan perbedaan hasil eksperimen dan apa hubungan temuan tersebut dengan catatan Dimitri?',
      evidence: [
        ['Catatan Drosophila melanogaster', 'Warna mata merah dominan (Xᴿ), putih resesif (Xʳ). Betina memiliki XX dan jantan XY.'],
        ['Persilangan dalam buku kerja', 'Betina XᴿXʳ disilangkan dengan jantan XʳY. Pada tiap jenis kelamin diharapkan sekitar 1:1 mata merah dan putih; jumlah sampel nyata tetap dapat bervariasi.'],
        ['Tabel hasil asli dan laporan', 'Lembar pengamatan mencatat 12 betina merah, 11 betina putih, 13 jantan merah, dan 12 jantan putih. Laporan resmi menyebut 46 merah dan 2 putih.'],
        ['Catatan korespondensi', 'Dimitri pernah meminta salinan hasil eksperimen lalat buah beberapa bulan sebelum laporan resmi diterbitkan. Permintaan itu relevan untuk ditelusuri, tetapi belum membuktikan keterlibatan.']
      ]
    },
    {
      title: 'THE ALTERED EXPERIMENT',
      subtitle: 'Siapa yang Mengubah Hasil Penelitian?',
      question: 'Apakah tindakan Elena menunjukkan keterlibatan dalam pencurian, atau justru merupakan upaya mempertahankan bukti? Jelaskan berdasarkan seluruh temuan investigasi.',
      evidence: [
        ['Perbandingan label', 'Nomor pada beberapa wadah berbeda dari nomor pada buku catatan. Perubahan label membuat hasil persilangan tampak berasal dari kelompok spesimen lain.'],
        ['Urutan waktu', 'Sebagian catatan tidak tersusun sesuai tanggal eksperimen. Surat permintaan data mendahului laporan resmi yang menggunakan hasil tersebut.'],
        ['Temuan Elena', 'Elena mengakui pernah memindahkan spesimen setelah menemukan label yang tertukar. Ia menyimpan beberapa spesimen asli agar dapat dibandingkan kembali, tetapi tidak melaporkan temuannya kepada Mikhail.'],
        ['Batas kesimpulan', 'Akses, pemindahan spesimen, atau rasio yang menyimpang sendiri tidak membuktikan pencurian. Bandingkan pola biologis, catatan asli, urutan waktu, serta kepentingan tiap orang.']
      ]
    },
    {
      title: 'THE FINAL VERDICT',
      subtitle: 'Siapa Dalang di Balik Manipulasi Penelitian?',
      question: 'Sampaikan Claim, Evidence, dan Reasoning. Jelaskan siapa yang bertanggung jawab, motifnya, mengapa Elena dicurigai, serta bukti yang mendukung keputusanmu.',
      evidence: [
        ['Claim', 'Tuliskan siapa yang menurutmu memanipulasi hasil penelitian dan apakah Elena terbukti mencuri.'],
        ['Evidence', 'Pilih setidaknya dua kelompok bukti dari catatan penelitian, pola Mendel, data Drosophila, atau dokumentasi/akses.'],
        ['Reasoning', 'Hubungkan bukti dengan kesimpulan. Jelaskan motif, bagaimana kecurigaan diarahkan kepada Elena, dan batas kesimpulan ilmiah.']
      ]
    }
  ];

  const defaultProgress = {
    currentStage: 1,
    furthestStage: 1,
    answers: {},
    finalAnswers: { claim: '', evidence: '', reasoning: '' },
    completed: false
  };
  let progress = loadProgress();
  let owned = false;
  let session = null;
  let sessionPromise = null;
  let paymentPoll = null;
  let scrollLocked = false;
  let ceremonyRunning = false;

  const elements = {};

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return structuredClone(defaultProgress);
      const parsed = {
        ...structuredClone(defaultProgress),
        ...saved,
        answers: saved.answers && typeof saved.answers === 'object' ? saved.answers : {},
        finalAnswers: {
          ...defaultProgress.finalAnswers,
          ...(saved.finalAnswers && typeof saved.finalAnswers === 'object' ? saved.finalAnswers : {})
        }
      };
      parsed.currentStage = clampStage(parsed.currentStage);
      parsed.furthestStage = Math.max(parsed.currentStage, clampStage(parsed.furthestStage));
      parsed.furthestStage = Math.min(STAGE_COUNT, parsed.furthestStage);
      return parsed;
    } catch (error) {
      console.error('Unable to load Case 2 progress:', error);
      return structuredClone(defaultProgress);
    }
  }

  function clampStage(stage) {
    const number = Number(stage);
    return Number.isInteger(number) ? Math.min(STAGE_COUNT, Math.max(1, number)) : 1;
  }

  function persistProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      return true;
    } catch (error) {
      console.error('Unable to save Case 2 progress:', error);
      showCaseToast('Jawaban belum dapat disimpan di perangkat ini.');
      return false;
    }
  }

  function showCaseToast(message) {
    const toast = elements.toast;
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('visible'), 3200);
  }

  function updateBoardTogglePosition() {
    const header = document.querySelector('.case2-header');
    if (!header || !elements.boardToggle) return;
    elements.boardToggle.classList.toggle('is-floating', header.getBoundingClientRect().bottom < 0);
  }

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function renderStageNav() {
    elements.stageNav.replaceChildren();
    stages.forEach((stage, index) => {
      const number = index + 1;
      const button = makeElement('button', 'case2-stage-tab');
      button.type = 'button';
      button.disabled = number > progress.furthestStage;
      button.classList.toggle('active', number === progress.currentStage);
      button.setAttribute('aria-current', number === progress.currentStage ? 'step' : 'false');
      const step = makeElement('span', 'case2-stage-tab-number', `0${number}`);
      const title = makeElement('span', 'case2-stage-tab-title', stage.title);
      button.append(step, title);
      button.addEventListener('click', () => setStage(number));
      elements.stageNav.append(button);
    });
  }

  function createEvidenceCard(title, text) {
    const card = makeElement('article', 'case2-evidence-card');
    card.append(
      makeElement('span', 'case2-evidence-label', 'DOKUMEN / BUKTI'),
      makeElement('h3', '', title),
      makeElement('p', '', text)
    );
    return card;
  }

  function renderStage() {
    const stage = stages[progress.currentStage - 1];
    renderStageNav();
    elements.stageContent.replaceChildren();

    const article = makeElement('article', 'case2-stage-panel dossier-panel');
    article.append(
      makeElement('span', 'stage-badge', `TAHAP ${progress.currentStage} • ${stage.title}`),
      makeElement('h2', 'case2-stage-title', stage.subtitle),
      makeElement('p', 'case2-stage-lead', `Dr. Mikhail Varynsky memimpin penelitian di Varynsky Institute. Elena Vasiliev, Anastasia Varynskaya, dan peneliti tamu Dimitri Belov memiliki alasan berbeda untuk berada dekat arsip.`)
    );

    const evidenceGrid = makeElement('div', 'case2-evidence-grid');
    stage.evidence.forEach(([title, text]) => evidenceGrid.append(createEvidenceCard(title, text)));
    article.append(evidenceGrid);

    if (progress.currentStage < STAGE_COUNT) {
      const answerBlock = makeElement('section', 'case2-answer-block');
      const question = makeElement('h3', 'case2-question', stage.question);
      const answerLabel = makeElement('label', 'case2-answer-label', 'Apa informasi yang telah didapatkan?');
      const answer = document.createElement('textarea');
      answer.className = 'case2-answer-input';
      answer.id = `case2-answer-${progress.currentStage}`;
      answer.rows = 5;
      answer.maxLength = 5000;
      answer.placeholder = 'Catat temuanmu berdasarkan bukti. Jawaban tidak dinilai benar atau salah pada tahap ini.';
      answer.value = String(progress.answers[progress.currentStage] || '');
      answerLabel.htmlFor = answer.id;
      answer.addEventListener('input', () => {
        progress.answers[progress.currentStage] = answer.value;
        persistProgress();
      });

      const action = makeElement('button', 'btn-primary-noir case2-next-button', 'Simpan Catatan & Lanjutkan');
      action.type = 'button';
      action.addEventListener('click', () => saveStageAnswer(answer));
      answerBlock.append(question, answerLabel, answer, action);
      article.append(answerBlock);
    } else {
      article.append(createFinalVerdictForm(stage.question));
    }

    elements.stageContent.append(article);
    elements.stageContent.focus({ preventScroll: true });
    if (progress.completed) {
      requestAnimationFrame(runGavelSequence);
    }
  }

  function createFinalVerdictForm(questionText) {
    const form = makeElement('form', 'case2-answer-block case2-verdict-form');
    form.addEventListener('submit', event => {
      event.preventDefault();
      submitVerdict();
    });

    form.append(makeElement('h3', 'case2-question', questionText));
    const definitions = [
      ['claim', 'CLAIM • Siapa yang bertanggung jawab? Apakah Elena terbukti mencuri?', 3],
      ['evidence', 'EVIDENCE • Sebutkan bukti paling kuat dari setidaknya dua kelompok temuan.', 4],
      ['reasoning', 'REASONING • Jelaskan motif, mengapa Elena dicurigai, dan hubungan bukti dengan keputusanmu.', 5]
    ];

    definitions.forEach(([key, labelText, rows]) => {
      const label = makeElement('label', 'case2-answer-label', labelText);
      const textarea = document.createElement('textarea');
      textarea.id = `case2-final-${key}`;
      textarea.name = key;
      textarea.className = 'case2-answer-input';
      textarea.rows = rows;
      textarea.maxLength = 5000;
      textarea.required = true;
      textarea.value = String(progress.finalAnswers[key] || '');
      label.htmlFor = textarea.id;
      textarea.addEventListener('input', () => {
        progress.finalAnswers[key] = textarea.value;
        persistProgress();
      });
      form.append(label, textarea);
    });

    const message = makeElement('p', 'case2-verdict-feedback');
    message.id = 'case2-verdict-feedback';
    form.append(message);
    const submit = makeElement('button', 'btn-primary-noir case2-next-button', 'Ajukan Putusan');
    submit.type = 'submit';
    form.append(submit);
    if (progress.completed) form.append(createVerdictDocument());
    return form;
  }

  function saveStageAnswer(answer) {
    const text = answer.value.trim();
    if (!text) {
      showCaseToast('Isi catatan tahap ini sebelum melanjutkan.');
      answer.focus();
      return;
    }
    progress.answers[progress.currentStage] = text;
    progress.furthestStage = Math.min(STAGE_COUNT, Math.max(progress.furthestStage, progress.currentStage + 1));
    progress.currentStage = Math.min(STAGE_COUNT, progress.currentStage + 1);
    persistProgress();
    renderStage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setStage(stageNumber) {
    if (stageNumber > progress.furthestStage || ceremonyRunning) return;
    progress.currentStage = stageNumber;
    persistProgress();
    renderStage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.LUMOCASE_APP?.playClick();
  }

  function evidenceCategories(text) {
    const groups = [
      /\b(catatan|buku|log|akses|surat|tanggal|waktu|arsip|dokumen|laporan)\b/i,
      /\b(ABO|golongan darah|sampel|AB|Iᴬ|Iᴮ|ii)\b/i,
      /\b(mendel|dihibrid|rasio|RrYy|persilangan|spesimen|label)\b/i,
      /\b(drosophila|mata merah|mata putih|Xᴿ|Xʳ|kromosom)\b/i
    ];
    return groups.filter(pattern => pattern.test(text)).length;
  }

  function evaluateVerdict(values) {
    const correctClaim = /\b(dimitri|belov)\b/i.test(values.claim);
    const hasTwoEvidenceGroups = evidenceCategories(values.evidence) >= 2;
    const explainsMotive = /\b(pengakuan|kredit|menguasai|milik|hasil penelitian|penemuan)\b/i.test(values.reasoning);
    const connectsSuspicion = /\belena\b/i.test(values.reasoning) && values.reasoning.trim().length >= 100;
    return {
      passed: correctClaim && hasTwoEvidenceGroups && explainsMotive && connectsSuspicion,
      correctClaim,
      hasTwoEvidenceGroups,
      explainsMotive,
      connectsSuspicion
    };
  }

  function submitVerdict() {
    const fields = {
      claim: elements.stageContent.querySelector('#case2-final-claim')?.value.trim() || '',
      evidence: elements.stageContent.querySelector('#case2-final-evidence')?.value.trim() || '',
      reasoning: elements.stageContent.querySelector('#case2-final-reasoning')?.value.trim() || ''
    };
    progress.finalAnswers = fields;
    const evaluation = evaluateVerdict(fields);
    const feedback = elements.stageContent.querySelector('#case2-verdict-feedback');

    if (!evaluation.passed) {
      persistProgress();
      if (feedback) {
        feedback.textContent = 'Putusan belum cukup didukung. Pastikan Claim menyebut pihak yang bertanggung jawab, Evidence membandingkan sedikitnya dua kelompok bukti, dan Reasoning menjelaskan motif serta mengapa Elena dicurigai.';
        feedback.classList.add('is-error');
      }
      return;
    }

    progress.completed = true;
    persistProgress();
    if (feedback) {
      feedback.textContent = 'Putusan diterima. Bukti dan penalaran telah memenuhi kriteria CER simulasi.';
      feedback.classList.remove('is-error');
    }
    const form = elements.stageContent.querySelector('.case2-verdict-form');
    if (form && !form.querySelector('.case2-verdict-document')) {
      form.append(createVerdictDocument());
    }
    runGavelSequence();
  }

  function createVerdictDocument() {
    const document = makeElement('section', 'case2-verdict-document');
    document.id = 'case2-verdict-document';
    document.setAttribute('aria-labelledby', 'case2-document-title');
    const documentTitle = makeElement('h3', '', 'PUTUSAN AKHIR PENYELIDIKAN');
    documentTitle.id = 'case2-document-title';
    document.append(
      makeElement('p', 'case2-court-kicker', 'DOKUMEN RESMI PENGADILAN • SIMULASI LUMOCASE'),
      documentTitle,
      makeElement('p', '', 'Perkara #417/1922 • Berlin, 1922')
    );

    const verdict = makeElement('div', 'case2-verdict-summary');
    verdict.append(
      makeElement('p', '', 'Berdasarkan simulasi bukti, Dimitri Belov bertanggung jawab atas manipulasi catatan dan penghilangan buku penelitian. Motifnya adalah menguasai hasil penelitian dan memperoleh pengakuan ilmiah atas penemuan yang bukan miliknya.'),
      makeElement('p', '', 'Elena Vasiliev tidak terbukti mencuri penelitian. Pemindahan spesimen yang ia akui dilakukan setelah menemukan label tertukar; tindakan itu tidak menggantikan pemeriksaan bukti secara menyeluruh.')
    );
    document.append(verdict);

    const submitted = makeElement('div', 'case2-player-cer');
    submitted.append(
      makeElement('h4', '', 'Pernyataan pemain • Claim, Evidence, Reasoning'),
      makeElement('strong', '', 'Claim'),
      makeElement('p', '', progress.finalAnswers.claim || 'Belum diisi'),
      makeElement('strong', '', 'Evidence'),
      makeElement('p', '', progress.finalAnswers.evidence || 'Belum diisi'),
      makeElement('strong', '', 'Reasoning'),
      makeElement('p', '', progress.finalAnswers.reasoning || 'Belum diisi')
    );
    document.append(submitted);

    const court = makeElement('div', 'case2-gavel-court hidden');
    court.id = 'case2-gavel-court';
    court.append(
      makeElement('div', 'gavel-icon-anim case2-gavel-icon', '🔨'),
      makeElement('div', 'gavel-sound-words', 'TOK! • TOK! • TOK!'),
      makeElement('p', 'case2-court-stamp', 'PUTUSAN SIMULASI DIKETUK • LUMOCASE')
    );
    document.append(court);

    const certificate = makeElement('div', 'case2-certificate hidden');
    certificate.id = 'case2-certificate';
    certificate.append(
      makeElement('span', 'case2-certificate-kicker', 'SERTIFIKAT PENYELESAIAN CASE PREMIUM'),
      makeElement('h3', '', 'MASTER OF DETECTIVE'),
      makeElement('p', 'case2-certificate-player', window.LUMOCASE_APP?.getDetectiveName() || 'Detektif Medis'),
      makeElement('p', '', 'THE SILENT GENOME: THE FORGERY OF TRUTH'),
      makeElement('p', 'case2-certificate-signature', 'Dr. H. Richter • LUMOCASE • Simulasi Pendidikan Berlin 1922')
    );
    document.append(certificate);

    const printButton = makeElement('button', 'btn-secondary-noir case2-print-button', 'Cetak Putusan & Sertifikat');
    printButton.type = 'button';
    printButton.addEventListener('click', printCase2Document);
    document.append(printButton);
    return document;
  }

  function printCase2Document() {
    const body = document.body;
    const previousTarget = body.getAttribute('data-print-target');
    let timer = null;
    const restoreTarget = () => {
      window.removeEventListener('afterprint', restoreTarget);
      if (timer) clearTimeout(timer);
      if (previousTarget === null) body.removeAttribute('data-print-target');
      else body.setAttribute('data-print-target', previousTarget);
    };
    body.setAttribute('data-print-target', 'case2');
    window.addEventListener('afterprint', restoreTarget);
    window.print();
    timer = setTimeout(restoreTarget, 2000);
  }

  function runGavelSequence() {
    const court = document.getElementById('case2-gavel-court');
    const hammer = court?.querySelector('.case2-gavel-icon');
    const certificate = document.getElementById('case2-certificate');
    if (!court || !hammer || !certificate || court.dataset.played === 'true') return;
    court.dataset.played = 'true';
    ceremonyRunning = true;
    court.classList.remove('hidden');
    hammer.classList.add('gavel-striking');
    const knocks = [0, 620, 1240];
    knocks.forEach(delay => {
      setTimeout(() => window.LUMOCASE_APP?.playGavel(), delay + 240);
    });
    setTimeout(() => {
      hammer.classList.remove('gavel-striking');
      certificate.classList.remove('hidden');
      window.LUMOCASE_APP?.playAwardFanfare();
      certificate.scrollIntoView({ behavior: 'smooth', block: 'center' });
      ceremonyRunning = false;
    }, 2050);
  }

  function renderEvidenceBoard() {
    elements.evidenceEntries.replaceChildren();
    stages.slice(0, 5).forEach((stage, index) => {
      const card = makeElement('article', 'review-note-card case2-board-note');
      card.append(
        makeElement('span', 'stage-badge', `TAHAP ${index + 1}`),
        makeElement('h3', '', stage.subtitle),
        makeElement('p', '', stage.evidence.map(([title, text]) => `${title}: ${text}`).join('\n\n')),
        makeElement('h4', '', 'Catatan penyelidik'),
        makeElement('p', 'case2-board-answer', progress.answers[index + 1] || 'Belum diisi.')
      );
      elements.evidenceEntries.append(card);
    });
    const final = makeElement('article', 'review-note-card case2-board-note');
    final.append(
      makeElement('span', 'stage-badge', 'TAHAP 6'),
      makeElement('h3', '', 'Putusan akhir • CER'),
      makeElement('h4', '', 'Claim'),
      makeElement('p', 'case2-board-answer', progress.finalAnswers.claim || 'Belum diisi.'),
      makeElement('h4', '', 'Evidence'),
      makeElement('p', 'case2-board-answer', progress.finalAnswers.evidence || 'Belum diisi.'),
      makeElement('h4', '', 'Reasoning'),
      makeElement('p', 'case2-board-answer', progress.finalAnswers.reasoning || 'Belum diisi.')
    );
    elements.evidenceEntries.append(final);
  }

  function setBoardOpen(isOpen) {
    if (!elements.board || !elements.boardBackdrop) return;
    elements.board.classList.toggle('hidden', !isOpen);
    elements.boardBackdrop.classList.toggle('hidden', !isOpen);
    elements.boardToggle.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      window.LUMOCASE_APP?.lockPageScroll();
      scrollLocked = true;
      document.body.classList.add('case2-evidence-open');
      renderEvidenceBoard();
    } else {
      document.body.classList.remove('case2-evidence-open');
      if (scrollLocked) window.LUMOCASE_APP?.unlockPageScroll();
      scrollLocked = false;
      updateBoardTogglePosition();
    }
  }

  function apiUrl(endpoint) {
    const base = String(window.LUMOCASE_PAYMENT_API_BASE_URL || '').replace(/\/+$/, '');
    return `${base}${endpoint}`;
  }

  async function apiRequest(endpoint, options = {}) {
    const headers = { Accept: 'application/json', ...(options.headers || {}) };
    if (options.body) headers['Content-Type'] = 'application/json';
    if (options.auth) {
      const savedSession = await ensureSession();
      headers.Authorization = `Bearer ${savedSession.sessionToken}`;
    }

    const response = await fetch(apiUrl(endpoint), {
      method: options.method || 'GET',
      headers,
      ...(options.body ? { body: JSON.stringify(options.body) } : {})
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `Server pembayaran merespons HTTP ${response.status}.`);
    return result;
  }

  function readSession() {
    try {
      const stored = JSON.parse(localStorage.getItem(INSTALLATION_KEY) || 'null');
      if (stored && typeof stored.sessionToken === 'string' && typeof stored.installationId === 'string') return stored;
    } catch (error) {
      console.error('Unable to read Case 2 installation session:', error);
    }
    return null;
  }

  async function ensureSession() {
    if (session) return session;
    if (sessionPromise) return sessionPromise;
    const stored = readSession();
    if (stored) {
      session = stored;
      return session;
    }

    sessionPromise = (async () => {
      const created = await apiRequest('/api/installations', { method: 'POST' });
      if (!created.sessionToken || !created.installationId) throw new Error('Server tidak membuat sesi instalasi yang valid.');
      session = { sessionToken: created.sessionToken, installationId: created.installationId };
      try {
        localStorage.setItem(INSTALLATION_KEY, JSON.stringify(session));
      } catch (error) {
        session = null;
        console.error('Unable to persist Case 2 installation session:', error);
        throw new Error('Sesi pembelian tidak dapat disimpan pada perangkat ini.');
      }
      return session;
    })();
    try {
      return await sessionPromise;
    } finally {
      sessionPromise = null;
    }
  }

  function setOwned(value) {
    owned = Boolean(value);
    const card = document.getElementById('card-case-2');
    const badge = document.getElementById('case2-status-badge');
    const action = document.getElementById('case2-action-label');
    const lockIcon = document.querySelector('#btn-locked-case-2 .lock-icon');
    const stamp = document.querySelector('#card-case-2 .locked-stamp');
    card?.classList.toggle('case2-owned', owned);
    card?.classList.toggle('locked', !owned);
    if (badge) badge.textContent = owned ? 'AKSES AKTIF • DIMILIKI' : '🔒 PREMIUM • Rp10.000';
    if (action) action.textContent = owned ? 'BUKA CASE' : 'BELI CASE • Rp10.000';
    if (lockIcon) lockIcon.textContent = owned ? '➔' : '🔒';
    if (stamp) stamp.textContent = owned ? 'AKSES TERBUKA' : 'ARSIP PREMIUM';
    elements.buyButton.disabled = owned;
    elements.openButton.classList.toggle('hidden', !owned);
    if (owned && elements.paymentStatus) {
      elements.paymentStatus.textContent = 'Pembelian terverifikasi. Case ini sudah menjadi akses permanen pada instalasi ini.';
    }
  }

  async function refreshEntitlement() {
    const result = await apiRequest('/api/entitlements', { auth: true });
    setOwned(Array.isArray(result.ownedCaseIds) && result.ownedCaseIds.includes(CASE_ID));
    return owned;
  }

  function setPaymentMessage(message) {
    if (elements.paymentStatus) elements.paymentStatus.textContent = message;
  }

  function showPurchaseModal() {
    elements.paymentModal.classList.remove('hidden');
    window.LUMOCASE_APP?.lockPageScroll();
    scrollLocked = true;
    elements.buyButton.classList.remove('hidden');
    elements.qrContainer.classList.add('hidden');
    elements.qrImage.removeAttribute('src');
    elements.openButton.classList.toggle('hidden', !owned);
    setPaymentMessage('Memeriksa status kepemilikan case...');
    refreshEntitlement()
      .then(async isOwned => {
        if (isOwned) return;
        setPaymentMessage('Case premium seharga Rp10.000. Pembayaran QRIS akan diverifikasi oleh server.');
        const current = await apiRequest('/api/payments/current', { auth: true });
        if (current.payment && current.payment.status === 'pending') {
          showPaymentQr(current.payment);
        } else {
          await refreshEntitlement();
        }
      })
      .catch(error => {
        console.error('Unable to verify premium ownership:', error);
        setPaymentMessage(`Status pembelian belum dapat diverifikasi: ${error.message} Case tetap terkunci.`);
      });
  }

  function closePurchaseModal() {
    elements.paymentModal.classList.add('hidden');
    stopPaymentPolling();
    if (scrollLocked && !document.body.classList.contains('case2-evidence-open')) {
      window.LUMOCASE_APP?.unlockPageScroll();
      scrollLocked = false;
    }
  }

  function makeIdempotencyKey() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
  }

  async function beginPurchase() {
    elements.buyButton.disabled = true;
    setPaymentMessage('Membuat QRIS dinamis Rp10.000...');
    try {
      await ensureSession();
      const result = await apiRequest('/api/payments', {
        method: 'POST',
        auth: true,
        body: { caseId: CASE_ID, idempotencyKey: makeIdempotencyKey() }
      });
      if (!result.payment) throw new Error('Server tidak mengembalikan informasi transaksi.');
      showPaymentQr(result.payment);
    } catch (error) {
      console.error('Unable to create premium payment:', error);
      setPaymentMessage(`QRIS belum dapat dibuat: ${error.message}`);
    } finally {
      elements.buyButton.disabled = owned;
    }
  }

  function showPaymentQr(payment) {
    if (payment.status !== 'pending' || !payment.qrUrl) {
      setPaymentMessage('Transaksi tidak lagi menunggu pembayaran. Periksa status melalui server atau coba lagi.');
      return;
    }

    let qrUrl;
    try {
      qrUrl = new URL(payment.qrUrl, window.location.href);
    } catch {
      setPaymentMessage('Alamat QRIS dari server tidak valid.');
      return;
    }
    if (qrUrl.protocol !== 'https:') {
      setPaymentMessage('Alamat QRIS tidak aman. Pembayaran tidak dilanjutkan.');
      return;
    }

    elements.qrImage.src = qrUrl.toString();
    elements.qrContainer.classList.remove('hidden');
    setPaymentMessage(`QRIS Rp10.000 siap. Kedaluwarsa: ${new Date(payment.expiresAt).toLocaleString('id-ID')}. Menunggu verifikasi server.`);
    startPaymentPolling(payment.orderId);
  }

  function startPaymentPolling(orderId) {
    stopPaymentPolling();
    paymentPoll = setInterval(async () => {
      try {
        const result = await apiRequest(`/api/payments/${encodeURIComponent(orderId)}`, { auth: true });
        if (result.owned) {
          setOwned(true);
          stopPaymentPolling();
          setPaymentMessage('Pembayaran telah diverifikasi server. Case premium sekarang terbuka.');
          elements.qrContainer.classList.add('hidden');
          return;
        }

        const payment = result.payment;
        if (payment.status === 'pending') {
          setPaymentMessage('Pembayaran masih menunggu konfirmasi Midtrans. Case tetap terkunci sampai terverifikasi.');
        } else {
          stopPaymentPolling();
          elements.qrContainer.classList.add('hidden');
          setPaymentMessage(`Status transaksi: ${payment.status}. Case tetap terkunci jika pembayaran belum terverifikasi.`);
          elements.buyButton.disabled = false;
        }
      } catch (error) {
        console.error('Unable to poll payment status:', error);
        setPaymentMessage(`Verifikasi belum dapat diperiksa: ${error.message}. Case tetap terkunci.`);
      }
    }, 4000);
  }

  function stopPaymentPolling() {
    if (paymentPoll) clearInterval(paymentPoll);
    paymentPoll = null;
  }

  function startCase() {
    if (!owned) {
      showPurchaseModal();
      return;
    }
    closePurchaseModal();
    progress = loadProgress();
    window.LUMOCASE_APP?.switchScreen('screen-case2-investigation');
    renderStage();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function refreshOwnershipOnLoad() {
    const stored = readSession();
    if (!stored) {
      setOwned(false);
      return;
    }
    session = stored;
    try {
      await refreshEntitlement();
    } catch (error) {
      console.error('Unable to restore Case 2 ownership:', error);
      setOwned(false);
    }
  }

  function initialize() {
    elements.stageNav = document.getElementById('case2-stage-nav');
    elements.stageContent = document.getElementById('case2-stage-content');
    elements.evidenceEntries = document.getElementById('case2-evidence-entries');
    elements.board = document.getElementById('case2-evidence-board');
    elements.boardBackdrop = document.getElementById('case2-board-backdrop');
    elements.boardToggle = document.getElementById('btn-case2-evidence-board');
    elements.toast = document.getElementById('case2-toast');
    elements.paymentModal = document.getElementById('case2-payment-modal');
    elements.paymentStatus = document.getElementById('case2-payment-status');
    elements.buyButton = document.getElementById('btn-case2-buy');
    elements.openButton = document.getElementById('btn-case2-open');
    elements.qrContainer = document.getElementById('case2-qr-container');
    elements.qrImage = document.getElementById('case2-qr-image');

    if (!elements.stageNav || !elements.stageContent || !elements.paymentModal) return;

    const caseCard = document.getElementById('card-case-2');
    caseCard?.addEventListener('click', () => {
      window.LUMOCASE_APP?.initializeAudio();
      window.LUMOCASE_APP?.playClick();
      startCase();
    });
    document.getElementById('btn-case2-back')?.addEventListener('click', () => {
      setBoardOpen(false);
      window.LUMOCASE_APP?.switchScreen('screen-beranda');
    });
    elements.boardToggle?.addEventListener('click', () => setBoardOpen(true));
    document.getElementById('btn-case2-evidence-close')?.addEventListener('click', () => setBoardOpen(false));
    elements.boardBackdrop?.addEventListener('click', () => setBoardOpen(false));
    elements.buyButton?.addEventListener('click', beginPurchase);
    elements.openButton?.addEventListener('click', startCase);
    document.getElementById('btn-case2-payment-close')?.addEventListener('click', closePurchaseModal);
    elements.paymentModal.addEventListener('click', event => {
      if (event.target === elements.paymentModal) closePurchaseModal();
    });
    window.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        if (!elements.paymentModal.classList.contains('hidden')) closePurchaseModal();
        if (!elements.board.classList.contains('hidden')) setBoardOpen(false);
      }
    });
    window.addEventListener('scroll', updateBoardTogglePosition, { passive: true });
    window.addEventListener('resize', updateBoardTogglePosition);

    renderStage();
    setOwned(false);
    updateBoardTogglePosition();
    refreshOwnershipOnLoad();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})();
