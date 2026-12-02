/**
 * LUMOCASE - Arsip Forensik & Genetika Sejarah
 * Interactive Engine, Audio Synthesizer, & State Controller
 */

(function () {
  'use strict';

  // ==========================================
  // STATE MANAGEMENT
  // ==========================================
  const state = {
    detectiveName: 'Detektif Medis',
    currentScreen: 'screen-cover',
    currentStage: 1,
    audioEnabled: true,
    sfxEnabled: true,
    dialogueIndex: 0,
    isTyping: false,
    typewriterTimer: null,
    answers: { 1: null, 2: null, 3: null, 4: null, 5: null },
    finalVerdict: null,
    furthestStage: 1,
    caseCompleted: false,
    certificateShown: false
  };
  const pendingAnswerSaveTimers = Object.create(null);
  const ANSWER_AUTOSAVE_DELAY_MS = 300;
  let evidenceBoardScrollPosition = 0;
  let evidenceBoardLockedStyles = null;

  function lockEvidenceBoardPageScroll() {
    if (evidenceBoardLockedStyles) return;

    const rootStyle = document.documentElement.style;
    const bodyStyle = document.body.style;
    evidenceBoardLockedStyles = [
      [rootStyle, 'overflow'],
      [bodyStyle, 'overflow'],
      [bodyStyle, 'padding-right']
    ].map(([style, property]) => ({
      style,
      property,
      value: style.getPropertyValue(property),
      priority: style.getPropertyPriority(property)
    }));

    evidenceBoardScrollPosition = window.scrollY;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const currentPaddingRight = parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;

    rootStyle.setProperty('overflow', 'hidden');
    bodyStyle.setProperty('overflow', 'hidden');
    if (scrollbarWidth > 0) {
      bodyStyle.setProperty('padding-right', `${currentPaddingRight + scrollbarWidth}px`);
    }
  }

  function unlockEvidenceBoardPageScroll() {
    if (!evidenceBoardLockedStyles) return;

    evidenceBoardLockedStyles.forEach(({ style, property, value, priority }) => {
      if (value) {
        style.setProperty(property, value, priority);
      } else {
        style.removeProperty(property);
      }
    });

    evidenceBoardLockedStyles = null;
    window.scrollTo({ top: evidenceBoardScrollPosition, behavior: 'auto' });
  }

  function closeEvidenceBoard() {
    document.getElementById('evidence-board-panel')?.classList.add('hidden');
    document.getElementById('btn-toggle-evidence-board')?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('evidence-board-open');
    unlockEvidenceBoardPageScroll();
  }

  // Load persisted state if exists
  try {
    const savedName = localStorage.getItem('lumocase_detective_name');
    if (savedName) state.detectiveName = savedName;

    const savedMusicPreference = localStorage.getItem('lumocase_bgm_enabled');
    if (savedMusicPreference !== null) {
      state.audioEnabled = savedMusicPreference === 'true';
    }

    const savedEvidence = localStorage.getItem('lumocase_evidence_board');
    if (savedEvidence) {
      const evidence = JSON.parse(savedEvidence);
      state.answers = Object.assign(state.answers, evidence.answers || {});
      state.finalVerdict = evidence.finalVerdict || null;
    } else {
      const savedNotes = localStorage.getItem('lumocase_notes');
      if (savedNotes) {
        const legacyNotes = JSON.parse(savedNotes);
        Object.keys(state.answers).forEach(stage => {
          if (legacyNotes[stage]) {
            state.answers[stage] = {
              question: '',
              answer: legacyNotes[stage],
              updatedAt: new Date().toISOString()
            };
          }
        });
      }
    }
  } catch (e) {
    console.error('Unable to load saved investigation:', e);
  }

  for (let stage = 1; stage <= 5; stage++) {
    const entry = state.answers[stage];
    if (entry && entry.answer && entry.answer.trim()) {
      state.furthestStage = Math.min(stage + 1, 6);
    } else {
      break;
    }
  }

  // ==========================================
  // AUDIO SYNTHESIZER (WEB AUDIO API)
  // Noir Ambient Jazz & Procedural Sound Effects
  // ==========================================
  let audioCtx = null;
  let bgmAudio = null;
  let isBgmRunning = false;
  const BGM_VOLUME = 0.72;
  const BGM_SOURCE = 'assets/audio/musik-lumocase.mp3';

  function initAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
  }

  // Procedural Sound Effects (SFX)
  const soundFX = {
    click: function () {
      if (!state.sfxEnabled || !audioCtx) return;
      try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(140, audioCtx.currentTime + 0.04);
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.04);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.04);
      } catch (e) {}
    },

    typeKey: function () {
      if (!state.sfxEnabled || !audioCtx) return;
      try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800 + Math.random() * 400, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.03);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.03);
      } catch (e) {}
    },

    saveStamp: function () {
      if (!state.sfxEnabled || !audioCtx) return;
      try {
        // Deep thud
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(120, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(30, audioCtx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.35, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.15);
      } catch (e) {}
    },

    gavelBang: function () {
      if (!state.sfxEnabled || !audioCtx) return;
      try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(90, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(20, audioCtx.currentTime + 0.35);
        gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);

        // Filter for wooden hollow resonance
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(240, audioCtx.currentTime);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.35);
      } catch (e) {}
    },

    awardFanfare: function () {
      if (!state.sfxEnabled || !audioCtx) return;
      try {
        const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99]; // C E G C E G
        notes.forEach((freq, idx) => {
          setTimeout(() => {
            if (!audioCtx) return;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.6);
          }, idx * 120);
        });
      } catch (e) {}
    }
  };

  function ensureBgmAudio() {
    if (!bgmAudio) {
      bgmAudio = new Audio(BGM_SOURCE);
      bgmAudio.loop = true;
      bgmAudio.preload = 'auto';
      bgmAudio.volume = BGM_VOLUME;
    }
    return bgmAudio;
  }

  async function startBgm() {
    const music = ensureBgmAudio();
    try {
      await music.play();
      isBgmRunning = true;
      return true;
    } catch (error) {
      console.warn('Background music autoplay was blocked:', error);
      isBgmRunning = false;
      showToast('Aktivasi musik dibutuhkan. Klik tombol musik untuk memulai.');
      return false;
    }
  }

  function stopBgm() {
    isBgmRunning = false;
    if (bgmAudio) bgmAudio.pause();
  }

  function syncMusicControls() {
    const button = document.getElementById('btn-toggle-music');
    const icon = document.getElementById('music-icon');
    const label = document.getElementById('music-label');
    const wave = document.getElementById('audio-wave');
    button?.classList.toggle('active', state.audioEnabled);
    if (icon) icon.textContent = state.audioEnabled ? '🎶' : '🎵';
    if (label) label.textContent = state.audioEnabled ? 'Musik: HIDUP' : 'Musik: MATI';
    wave?.classList.toggle('hidden', !state.audioEnabled);
  }

  async function setMusicEnabled(enabled) {
    if (enabled) {
      state.audioEnabled = true;
      if (!(await startBgm())) {
        state.audioEnabled = false;
        syncMusicControls();
        return false;
      }
    } else {
      state.audioEnabled = false;
      stopBgm();
    }

    try {
      localStorage.setItem('lumocase_bgm_enabled', enabled ? 'true' : 'false');
    } catch (error) {}
    syncMusicControls();
    return true;
  }

  // ==========================================
  // DIALOGUE SCRIPT (PROMPT REQUIREMENTS)
  // ==========================================
  const dialogues = [
    {
      text: "Halo, selamat datang di Lumocase!",
      tip: "Saya adalah rekan penyelidik Anda. Mari kita selidiki arsip bersejarah ini bersama!"
    },
    {
      text: "Kamu diajak untuk memecahkan kasus berikut!",
      tip: "Gunakan ketajaman analisis forensik dan hukum genetika pewarisan sifat."
    },
    {
      text: "Pada suatu malam yang dingin di tahun 1920, polisi Berlin menyelamatkan seorang wanita muda yang mencoba melompat dari jembatan ke Sungai Spree. Wanita tersebut tidak membawa identitas, trauma berat, dan menolak bicara. Ia kemudian dibawa ke Rumah Sakit Jiwa Dalldorf di Berlin.",
      tip: "Catat tahun 1920 dan lokasi penemuan di Sungai Spree Berlin."
    },
    {
      text: "Dua tahun kemudian, wanita yang menggunakan nama Anna Anderson tersebut membuat pengakuan mengejutkan kepada publik Jerman: ia mengklaim dirinya adalah Putri Anastasia, anak kandung Tsar Nicholas II dari Rusia yang dirumorkan berhasil selamat dari eksekusi mati tahun 1918. Jika klaimnya benar, ia berhak atas jutaan Rubel milik kekaisaran Rusia yang disimpan di bank-bank Eropa.",
      tip: "Klaim Putri Anastasia melibatkan hak waris kekayaan raksasa kekaisaran Rusia!"
    },
    {
      text: "Anda adalah Tim Detektif Medis Kepolisian Berlin yang ditugaskan oleh pengadilan Jerman untuk membuktikan kebenaran klaim ini menggunakan ilmu pewarisan sifat.",
      tip: "Sekarang, mari masuki ruang penyelidikan bukti-bukti forensik!"
    }
  ];

  // ==========================================
  // UI & NAVIGATION CONTROLLER
  // ==========================================
  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.add('hidden');
    }, 3200);
  }

  function switchScreen(screenId) {
    document.querySelectorAll('.screen-view').forEach(s => {
      s.classList.remove('active-screen');
    });
    const target = document.getElementById(screenId);
    if (target) {
      target.classList.add('active-screen');
      state.currentScreen = screenId;
      const evidenceLauncher = document.getElementById('floating-evidence-board-widget');
      evidenceLauncher?.classList.toggle('hidden', screenId !== 'screen-investigation');
      if (screenId !== 'screen-investigation') {
        closeEvidenceBoard();
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    soundFX.click();
  }

  function updateDetectiveNameUI() {
    const name = state.detectiveName || 'Detektif Medis';
    const headerName = document.getElementById('header-user-name');
    const reviewName = document.getElementById('review-user-name');
    const certName = document.getElementById('cert-user-name');
    const inputName = document.getElementById('detective-name-input');

    if (headerName) headerName.textContent = name;
    if (reviewName) reviewName.textContent = name;
    if (certName) certName.textContent = name.toUpperCase();
    if (inputName) inputName.value = name;
  }

  // Cover Screen to Loading Sequence to Beranda
  async function handleCoverStart() {
    await setMusicEnabled(state.audioEnabled);
    soundFX.click();
    const actionBox = document.getElementById('cover-actions');
    const loadingBox = document.getElementById('cover-loading-container');
    const bar = document.getElementById('loading-bar');
    const statusText = document.getElementById('loading-status-text');

    actionBox.classList.add('hidden');
    loadingBox.classList.remove('hidden');

    const steps = [
      { pct: '25%', text: 'Membuka lemari arsip Dalldorf 1920...' },
      { pct: '55%', text: 'Menyiapkan mikroskop dan spesimen darah...' },
      { pct: '85%', text: 'Mengumpulkan berkas silsilah dinasti Romanov...' },
      { pct: '100%', text: 'Penyelidikan Forensik Siap!' }
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < steps.length) {
        bar.style.width = steps[currentStep].pct;
        statusText.textContent = steps[currentStep].text;
        soundFX.typeKey();
        currentStep++;
      } else {
        clearInterval(interval);
        setTimeout(() => {
          switchScreen('screen-beranda');
          showToast(`Selamat datang di tim Sherlock Holmes, ${state.detectiveName}!`);
        }, 500);
      }
    }, 550);
  }

  // Typewriter Dialogue Effect
  function showDialogue(index) {
    if (index < 0 || index >= dialogues.length) return;
    state.dialogueIndex = index;
    const data = dialogues[index];

    const dialogueText = document.getElementById('dialogue-text');
    const counter = document.getElementById('dialogue-counter');
    const btnPrev = document.getElementById('btn-dialogue-prev');
    const btnNext = document.getElementById('btn-dialogue-next');
    const btnStartStages = document.getElementById('btn-start-stages');

    counter.textContent = `Langkah ${index + 1} dari ${dialogues.length}`;

    btnPrev.disabled = (index === 0);
    btnPrev.classList.toggle('disabled', index === 0);

    if (index === dialogues.length - 1) {
      btnNext.classList.add('hidden');
      btnStartStages.classList.remove('hidden');
    } else {
      btnNext.classList.remove('hidden');
      btnStartStages.classList.add('hidden');
    }

    // Typewriter effect
    if (state.typewriterTimer) clearInterval(state.typewriterTimer);
    dialogueText.textContent = '';
    state.isTyping = true;
    let charIndex = 0;
    const fullText = data.text;

    state.typewriterTimer = setInterval(() => {
      if (charIndex < fullText.length) {
        dialogueText.textContent += fullText.charAt(charIndex);
        if (charIndex % 3 === 0) soundFX.typeKey();
        charIndex++;
      } else {
        clearInterval(state.typewriterTimer);
        state.isTyping = false;
      }
    }, 22);

  }

  function completeTypingInstantly() {
    if (state.isTyping && state.typewriterTimer) {
      clearInterval(state.typewriterTimer);
      state.isTyping = false;
      const dialogueText = document.getElementById('dialogue-text');
      dialogueText.textContent = dialogues[state.dialogueIndex].text;
    }
  }

  // Stage Switcher
  function goToStage(stageNum) {
    const num = parseInt(stageNum, 10);
    if (isNaN(num) || num < 1 || num > 6) return;
    if (num > state.furthestStage) {
      showToast('Selesaikan catatan tahap sebelumnya terlebih dahulu.');
      return;
    }

    if (num !== state.currentStage) {
      flushPendingAnswerSave(state.currentStage);
    }
    state.currentStage = num;

    // Update tab bar
    document.querySelectorAll('.stage-nav-btn').forEach(btn => {
      const btnStage = parseInt(btn.getAttribute('data-stage'), 10);
      btn.classList.toggle('active', btnStage === num);
    });

    // Update panels
    for (let i = 1; i <= 6; i++) {
      const panel = document.getElementById(`stage-panel-${i}`);
      if (panel) {
        panel.classList.toggle('hidden', i !== num);
        panel.classList.toggle('active', i === num);
      }
    }

    renderEvidenceBoard();

    const statStage = document.getElementById('stat-stage');
    if (statStage) statStage.textContent = `Tahap ${num}`;

    soundFX.click();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function persistEvidenceBoard() {
    try {
      localStorage.setItem('lumocase_evidence_board', JSON.stringify({
        answers: state.answers,
        finalVerdict: state.finalVerdict
      }));
      return true;
    } catch (e) {
      console.error('Unable to save the evidence board:', e);
      return false;
    }
  }

  function cancelPendingAnswerSave(stageNum) {
    const timer = pendingAnswerSaveTimers[stageNum];
    if (timer === undefined) return false;
    clearTimeout(timer);
    delete pendingAnswerSaveTimers[stageNum];
    return true;
  }

  function flushPendingAnswerSave(stageNum) {
    if (!cancelPendingAnswerSave(stageNum)) return false;
    return saveStageAnswer(stageNum, false);
  }

  function scheduleAnswerSave(stageNum) {
    cancelPendingAnswerSave(stageNum);
    pendingAnswerSaveTimers[stageNum] = setTimeout(() => {
      delete pendingAnswerSaveTimers[stageNum];
      saveStageAnswer(stageNum, false);
    }, ANSWER_AUTOSAVE_DELAY_MS);
  }

  function saveStageAnswer(stageNum, notify) {
    cancelPendingAnswerSave(stageNum);
    if (state.caseCompleted) {
      if (notify) showToast('Kasus telah selesai. Pilih "Mulai Kasus Baru" untuk mencatat jawaban lagi.');
      return false;
    }

    const textarea = document.getElementById(`input-stage-${stageNum}`);
    const prompt = document.querySelector(`label[for="input-stage-${stageNum}"]`);
    if (!textarea || !prompt) return false;

    const answerValue = textarea.value;
    const answer = answerValue.trim();
    const question = prompt.textContent.trim();
    const status = document.getElementById(`status-stage-${stageNum}`);
    if (notify && !answer) {
      textarea.focus();
      showToast('Tuliskan jawaban singkat sebelum melanjutkan.');
      return false;
    }

    const previousAnswer = state.answers[stageNum];
    const answerChanged = !previousAnswer
      || previousAnswer.question !== question
      || previousAnswer.answer !== answerValue;

    if (answerChanged) {
      state.answers[stageNum] = {
        question,
        answer: answerValue,
        updatedAt: new Date().toISOString()
      };
    }

    if ((answerChanged || notify) && !persistEvidenceBoard()) {
      if (status) status.textContent = 'Gagal menyimpan. Periksa penyimpanan browser.';
      return false;
    }

    if (status) status.textContent = answer ? 'Petunjuk berhasil dicatat.' : 'Jawaban belum ditulis.';
    if (answerChanged) renderEvidenceBoard();
    if (notify) {
      state.furthestStage = Math.max(state.furthestStage, stageNum + 1);
      soundFX.saveStamp();
      showToast('Hasil pengamatan telah ditambahkan ke Evidence Board.');
    }
    return true;
  }

  function appendEvidenceText(parent, tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = text;
    parent.appendChild(element);
    return element;
  }

  function renderEvidenceBoard() {
    const board = document.getElementById('evidence-board-entries');
    const panel = document.getElementById('evidence-board-panel');
    if (!board || (panel && panel.classList.contains('hidden'))) return;
    board.textContent = '';

    const stageTitles = [
      'Tahap 1 — Spesimen Darah',
      'Tahap 2 — Penyakit Kerajaan',
      'Tahap 3 — Identitas dan Sifat Fisik',
      'Tahap 4 — DNA Mitokondria',
      'Tahap 5 — Forensik Dental',
      'Tahap 6 — Keputusan Akhir'
    ];

    stageTitles.forEach((title, index) => {
      const stage = index + 1;
      const card = document.createElement('article');
      card.className = 'review-note-item evidence-pin-card';
      card.dataset.stage = String(stage);
      const pin = document.createElement('span');
      pin.className = 'evidence-pin';
      pin.setAttribute('aria-hidden', 'true');
      card.appendChild(pin);
      appendEvidenceText(card, 'span', 'rn-label', title);

      if (stage < 6) {
        const prompt = document.querySelector(`label[for="input-stage-${stage}"]`);
        const entry = state.answers[stage];
        appendEvidenceText(card, 'p', 'rn-question', entry && entry.question
          ? entry.question
          : (prompt ? prompt.textContent.trim() : 'Pertanyaan investigasi'));
        appendEvidenceText(card, 'p', 'rn-content', entry && entry.answer && entry.answer.trim()
          ? entry.answer.trim()
          : 'Belum ada jawaban yang dicatat.');
      } else {
        const finalQuestion = document.querySelector('.final-verdict-heading h3');
        appendEvidenceText(card, 'p', 'rn-question', finalQuestion ? finalQuestion.textContent.trim() : '');
        if (state.finalVerdict) {
          appendEvidenceText(card, 'p', 'rn-content', `Claim: ${state.finalVerdict.claimText}\nEvidence: ${state.finalVerdict.evidence}\nReasoning: ${state.finalVerdict.reasoning}`);
        } else {
          appendEvidenceText(card, 'p', 'rn-content', 'Belum ada keputusan akhir.');
        }
      }

      board.appendChild(card);
    });
  }

  function evaluateFinalVerdict(claim, evidence, reasoning) {
    const normalizedEvidence = evidence.toLocaleLowerCase('id');
    const normalizedReasoning = reasoning.toLocaleLowerCase('id');
    const relevantEvidence = /(golongan darah|abo|hemofilia|dihibrid|genotipe|dna|mtdna|mitokond|maternal|schanzkowska|romanov|alexandra|geraham|rontgen|dental)/i.test(normalizedEvidence);
    const strongEvidence = /(mtdna|mitokond|dna)/i.test(normalizedEvidence)
      && /(schanzkowska|romanov|alexandra|sekuens|urutan)/i.test(normalizedEvidence);
    const reasoningMechanism = /(maternal|garis ibu|diwariskan|pewarisan|keturunan|genetik|sekuens|urutan|alel|genotipe|persilangan|mtdna|mitokond)/i.test(normalizedReasoning);
    const reasoningConnection = /(karena|sebab|sehingga|maka|menunjukkan|berarti|tidak cocok|tidak sesuai|berbeda|identik|cocok|sama|bukan|membandingkan|mendukung)/i.test(normalizedReasoning);
    const claimCorrect = claim === 'not-anastasia';

    return {
      claimCorrect,
      relevantEvidence,
      strongEvidence,
      reasoningAccurate: reasoningMechanism && reasoningConnection,
      claimText: claim === 'anastasia'
        ? 'Anna Anderson benar merupakan Anastasia Romanov.'
        : 'Anna Anderson bukan merupakan Anastasia Romanov.'
    };
  }

  function renderForensicClosingStatement(evaluation) {
    const section = document.getElementById('forensic-closing-statement');
    const verdict = state.finalVerdict;
    if (!section || !verdict || !evaluation) return;

    const stageTitles = [
      'Golongan darah',
      'Catatan hemofilia',
      'Identitas dan pewarisan',
      'Perbandingan mtDNA',
      'Forensik dental'
    ];
    const evidenceList = document.getElementById('forensic-stage-evidence');
    if (evidenceList) {
      evidenceList.replaceChildren();
      stageTitles.forEach((title, index) => {
        const stage = index + 1;
        const entry = state.answers[stage];
        const item = document.createElement('li');
        const heading = document.createElement('strong');
        const answer = document.createElement('p');
        heading.textContent = `Tahap ${stage} — ${title}`;
        answer.textContent = entry && entry.answer && entry.answer.trim()
          ? entry.answer.trim()
          : 'Jawaban belum diisi.';
        item.append(heading, answer);
        evidenceList.appendChild(item);
      });
    }

    const setText = (id, value) => {
      const element = document.getElementById(id);
      if (element) element.textContent = value;
    };
    const claimText = verdict.claimText || (verdict.claim === 'anastasia'
      ? 'Anna Anderson benar merupakan Anastasia Romanov.'
      : 'Anna Anderson bukan merupakan Anastasia Romanov.');
    const evaluationDate = verdict.evaluatedAt ? new Date(verdict.evaluatedAt) : null;
    const formattedDate = evaluationDate && !Number.isNaN(evaluationDate.getTime())
      ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(evaluationDate)
      : 'Tidak tercatat';

    setText('forensic-evaluation-date', formattedDate);
    setText('forensic-detective-name', state.detectiveName);
    setText('forensic-signature-name', state.detectiveName);
    setText('forensic-signature-caption', state.detectiveName);
    setText('forensic-final-claim', claimText);
    const submittedEvidence = verdict.evidence && verdict.evidence.trim()
      ? verdict.evidence.trim()
      : 'Jawaban belum diisi.';
    const submittedReasoning = verdict.reasoning && verdict.reasoning.trim()
      ? verdict.reasoning.trim()
      : 'Jawaban belum diisi.';
    setText('forensic-cer-claim', claimText || 'Jawaban belum diisi.');
    setText('forensic-cer-evidence', submittedEvidence);
    setText('forensic-cer-reasoning', submittedReasoning);
    setText('forensic-cer-evaluation', [
      evaluation.claimCorrect ? 'Claim sesuai dengan kriteria simulasi.' : 'Claim belum sesuai dengan kriteria simulasi.',
      evaluation.strongEvidence
        ? 'Evidence kuat dan menyebut perbandingan mtDNA.'
        : evaluation.relevantEvidence
          ? 'Evidence relevan, tetapi belum menyebut pembanding mtDNA secara kuat.'
          : 'Evidence belum menunjuk bukti spesifik menurut rubrik.',
      evaluation.reasoningAccurate
        ? 'Reasoning menghubungkan mekanisme ilmiah dengan bukti.'
        : 'Hubungan mekanisme ilmiah dan bukti perlu dijelaskan lebih lanjut.'
    ].join(' '));
    setText('forensic-selected-evidence', submittedEvidence);
    setText('forensic-selected-reasoning', submittedReasoning);
    section.classList.add('hidden');
  }

  function renderCertificateStageRecap() {
    const recap = document.getElementById('certificate-stage-recap-cards');
    if (!recap) return;

    const stageDetails = [
      {
        icon: '🩸',
        title: 'Spesimen darah',
        evidence: 'Berkas mencatat Nicholas II bergolongan A (IᴬIᴼ), Alexandra B (IᴮIᴼ), dan Anna O (IᴼIᴼ).'
      },
      {
        icon: '🧬',
        title: 'Penyakit kerajaan',
        evidence: 'Alexei tercatat memiliki hemofilia (XʰY); berkas tidak memuat hasil genotipe Anna untuk dibandingkan.'
      },
      {
        icon: '🗂️',
        title: 'Identitas dan pewarisan',
        evidence: 'Arsip simulasi menyajikan persilangan HhAa × HhAa dan ciri fisik sebagai petunjuk, bukan identifikasi final.'
      },
      {
        icon: '🔬',
        title: 'DNA mitokondria',
        evidence: 'Dalam data simulasi, sekuens mtDNA Anna sama dengan sampel Schanzkowska dan berbeda dari Alexandra.'
      },
      {
        icon: '🦷',
        title: 'Forensik dental',
        evidence: 'Ringkasan pemeriksaan simulasi melaporkan empat perbedaan geraham antara Anna dan catatan Anastasia.'
      }
    ];

    recap.replaceChildren();
    stageDetails.forEach((detail, index) => {
      const stage = index + 1;
      const card = document.createElement('article');
      card.className = 'certificate-stage-recap-card';
      appendEvidenceText(card, 'span', 'certificate-stage-recap-label', `${detail.icon} TAHAP ${stage}`);
      appendEvidenceText(card, 'h4', 'certificate-stage-recap-title', detail.title);
      appendEvidenceText(card, 'p', 'certificate-stage-recap-evidence', detail.evidence);

      const answer = state.answers[stage];
      appendEvidenceText(card, 'span', 'certificate-stage-recap-answer-label', 'CATATAN PENYELIDIK');
      if (answer && answer.question) {
        appendEvidenceText(card, 'p', 'certificate-stage-recap-question', answer.question);
      }
      appendEvidenceText(
        card,
        'p',
        'certificate-stage-recap-answer',
        answer && answer.answer && answer.answer.trim()
          ? answer.answer.trim()
          : 'Belum ada catatan jawaban.'
      );
      recap.appendChild(card);
    });
  }

  function showFinalResultsSlide() {
    if (!state.finalVerdict
      || !state.finalVerdict.evaluation
      || !state.finalVerdict.evaluation.claimCorrect) return;

    const evaluationSlide = document.getElementById('final-evaluation-slide');
    const resultsSlide = document.getElementById('final-results-slide');
    if (!evaluationSlide || !resultsSlide) return;

    renderCertificateStageRecap();
    evaluationSlide.classList.add('hidden');
    resultsSlide.classList.remove('hidden');
    soundFX.click();
    resultsSlide.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function showFinalEvaluationSlide(scrollTarget) {
    const evaluationSlide = document.getElementById('final-evaluation-slide');
    const resultsSlide = document.getElementById('final-results-slide');
    if (!evaluationSlide || !resultsSlide) return;

    resultsSlide.classList.add('hidden');
    evaluationSlide.classList.remove('hidden');
    soundFX.click();
    (scrollTarget || evaluationSlide).scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function presentFinalEvaluation(evaluation) {
    const feedback = document.getElementById('final-verdict-feedback');
    const form = document.getElementById('final-verdict-form');
    const ceremony = document.getElementById('final-court-ceremony');
    const ceremonyAction = document.getElementById('court-gavel-action');
    const gavelBox = document.getElementById('gavel-knock-box');
    const gavelIcon = document.getElementById('gavel-icon');
    const decree = document.getElementById('judge-decree');
    const award = document.getElementById('btn-claim-award');
    const failureOutcome = document.getElementById('final-feedback-outcome');
    const returnHomeButton = document.getElementById('btn-return-home-after-failure');
    const openResultsButton = document.getElementById('btn-open-final-results');
    const forensicLetter = document.getElementById('forensic-closing-statement');
    if (forensicLetter) forensicLetter.classList.add('hidden');
    if (!feedback || !form) return;

    document.getElementById('final-feedback-title').textContent = evaluation.claimCorrect
      ? 'Keputusanmu tepat.'
      : 'Keputusanmu belum sesuai dengan bukti.';
    if (failureOutcome) {
      failureOutcome.textContent = 'Sertifikat tidak diberikan. Kembali ke Beranda untuk mengulang penyelidikan.';
      failureOutcome.classList.toggle('hidden', evaluation.claimCorrect);
    }
    if (returnHomeButton) returnHomeButton.classList.toggle('hidden', evaluation.claimCorrect);
    if (openResultsButton) openResultsButton.classList.toggle('hidden', !evaluation.claimCorrect);
    document.getElementById('final-feedback-claim').textContent = evaluation.claimCorrect
      ? 'Anna Anderson bukan merupakan Anastasia Romanov.'
      : 'Bukti yang tersedia mendukung bahwa Anna Anderson bukan merupakan Anastasia Romanov.';
    document.getElementById('final-feedback-evidence').textContent = evaluation.relevantEvidence
      ? (evaluation.strongEvidence
        ? 'Kamu menggunakan perbandingan DNA sebagai bukti utama. Pada Tahap 4, sekuens Anna sesuai dengan sampel keluarga Schanzkowska dan berbeda dari garis maternal Romanov.'
        : 'Bukti yang kamu sebutkan berkaitan dengan penyelidikan. Perkuat argumen dengan membandingkan sekuens mtDNA Anna, keluarga Schanzkowska, dan garis Romanov di Tahap 4.')
      : 'Alasanmu belum menunjuk bukti spesifik. Gunakan catatan tahap, terutama perbandingan mtDNA di Tahap 4, dan jelaskan sumber petunjuknya.';
    document.getElementById('final-feedback-reasoning').textContent = evaluation.reasoningAccurate
      ? 'Kamu menghubungkan bukti dengan prinsip pewarisan. mtDNA diwariskan melalui garis ibu, sehingga perbedaan sekuens menunjukkan bahwa garis maternal Anna tidak sesuai dengan Romanov.'
      : 'Jelaskan hubungan ilmiahnya dengan lebih jelas: mtDNA diwariskan melalui garis ibu; bandingkan sampel Anna dengan keluarga Schanzkowska dan garis maternal Romanov.';

    feedback.classList.remove('hidden');
    renderForensicClosingStatement(evaluation);
    form.querySelectorAll('input, textarea, button').forEach(control => {
      control.disabled = true;
    });
    if (ceremony) ceremony.classList.toggle('hidden', !evaluation.claimCorrect);
    if (!evaluation.claimCorrect) {
      if (award) award.classList.add('hidden');
      document.getElementById('final-evaluation-slide')?.classList.remove('hidden');
      document.getElementById('final-results-slide')?.classList.add('hidden');
      renderEvidenceBoard();
      return;
    }

    if (state.finalVerdict && state.finalVerdict.courtCeremonyComplete) {
      if (ceremonyAction) ceremonyAction.classList.add('hidden');
      if (gavelBox) gavelBox.classList.remove('hidden');
      if (gavelIcon) gavelIcon.classList.add('gavel-striking');
      if (decree) decree.classList.add('visible');
      if (award) award.classList.remove('hidden');
      document.querySelectorAll('.knock-word').forEach(word => word.classList.add('visible'));
    } else {
      if (ceremonyAction) ceremonyAction.classList.remove('hidden');
      if (gavelBox) gavelBox.classList.add('hidden');
      if (award) award.classList.add('hidden');
    }
    renderEvidenceBoard();
    if (state.finalVerdict && state.finalVerdict.courtCeremonyComplete) {
      showCertificateAward();
      forensicLetter?.classList.remove('hidden');
    }
  }

  function printCaseDocument(target) {
    const body = document.body;
    const previousTarget = body.getAttribute('data-print-target');
    const restorePrintTarget = () => {
      if (previousTarget) {
        body.setAttribute('data-print-target', previousTarget);
      } else {
        body.removeAttribute('data-print-target');
      }
    };

    body.setAttribute('data-print-target', target);
    window.addEventListener('afterprint', restorePrintTarget, { once: true });
    window.print();
  }

  function handleAnnounceFinalVerdict() {
    if (!state.finalVerdict
      || !state.finalVerdict.evaluation
      || !state.finalVerdict.evaluation.claimCorrect
      || state.finalVerdict.courtCeremonyComplete) return;

    soundFX.click();
    const action = document.getElementById('court-gavel-action');
    const gavelBox = document.getElementById('gavel-knock-box');
    const gavelIcon = document.getElementById('gavel-icon');
    const gavelWords = document.getElementById('gavel-words');
    const decree = document.getElementById('judge-decree');
    const award = document.getElementById('btn-claim-award');

    if (action) action.classList.add('hidden');
    if (gavelBox) gavelBox.classList.remove('hidden');
    if (gavelIcon) gavelIcon.classList.add('gavel-striking');

    const knocks = gavelWords ? gavelWords.querySelectorAll('.knock-word') : [];
    knocks.forEach((word, index) => {
      setTimeout(() => {
        word.classList.add('visible');
        soundFX.gavelBang();
      }, (index + 1) * 550);
    });

    setTimeout(() => {
      if (decree) decree.classList.add('visible');
      if (award) award.classList.remove('hidden');
      state.finalVerdict.courtCeremonyComplete = true;
      if (!persistEvidenceBoard()) {
        showToast('Putusan dibacakan, tetapi status upacara gagal disimpan.');
        return;
      }
      showCertificateAward();
      document.getElementById('forensic-closing-statement')?.classList.remove('hidden');
      showToast('⚖️ Putusan dibacakan. Sertifikat dan pernyataan penutup ditampilkan.');
    }, 2400);
  }

  function showCertificateAward() {
    if (!state.finalVerdict
      || !state.finalVerdict.evaluation
      || !state.finalVerdict.evaluation.claimCorrect
      || state.certificateShown) return false;

    state.certificateShown = true;
    state.caseCompleted = true;
    persistEvidenceBoard();

    const evaluationSlide = document.getElementById('final-evaluation-slide');
    const resultsSlide = document.getElementById('final-results-slide');
    const certWrap = document.getElementById('award-certificate-container');
    const ceremony = document.getElementById('final-court-ceremony');
    const forensicLetter = document.getElementById('forensic-closing-statement');

    evaluationSlide?.classList.add('hidden');
    resultsSlide?.classList.remove('hidden');
    certWrap?.classList.remove('hidden');
    ceremony?.classList.add('hidden');
    if (certWrap && forensicLetter && forensicLetter.parentElement !== resultsSlide) {
      certWrap.after(forensicLetter);
    }

    renderCertificateStageRecap();
    updateDetectiveNameUI();

    for (let stage = 1; stage <= 5; stage++) {
      const textarea = document.getElementById(`input-stage-${stage}`);
      if (textarea) textarea.readOnly = true;
    }

    soundFX.awardFanfare();
    certWrap?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast('🏆 Sertifikat Master of Detective telah ditampilkan.');
    return true;
  }

  // Claim Award & Show Certificate
  function handleClaimAward() {
    if (!state.finalVerdict
      || !state.finalVerdict.evaluation
      || !state.finalVerdict.evaluation.claimCorrect) return;
    if (!showCertificateAward()) return;

    const savedProgressCleared = clearSavedCaseProgress();
    showToast(savedProgressCleared
      ? '🏆 Sertifikat diterima! Data jawaban tersimpan telah direset.'
      : 'Sertifikat diterima, tetapi data jawaban gagal direset. Periksa penyimpanan browser.');
  }

  function clearSavedCaseProgress() {
    Object.keys(pendingAnswerSaveTimers).forEach(cancelPendingAnswerSave);
    try {
      localStorage.removeItem('lumocase_evidence_board');
      localStorage.removeItem('lumocase_notes');
      return true;
    } catch (e) {
      console.error('Unable to clear saved investigation:', e);
      return false;
    }
  }

  function resetCaseProgress() {
    if (!clearSavedCaseProgress()) {
      showToast('Progres kasus gagal dihapus. Periksa penyimpanan browser lalu coba lagi.');
      return false;
    }

    state.answers = { 1: null, 2: null, 3: null, 4: null, 5: null };
    state.finalVerdict = null;
    state.furthestStage = 1;
    state.currentStage = 1;
    state.caseCompleted = false;
    state.certificateShown = false;

    for (let stage = 1; stage <= 6; stage++) {
      if (stage <= 5) {
        const input = document.getElementById(`input-stage-${stage}`);
        const status = document.getElementById(`status-stage-${stage}`);
        if (input) {
          input.value = '';
          input.readOnly = false;
        }
        if (status) status.textContent = 'Jawaban tersimpan otomatis';
      }
      document.getElementById(`tab-stage-${stage}`)?.classList.toggle('active', stage === 1);
      document.getElementById(`stage-panel-${stage}`)?.classList.toggle('active', stage === 1);
      document.getElementById(`stage-panel-${stage}`)?.classList.toggle('hidden', stage !== 1);
    }

    const finalForm = document.getElementById('final-verdict-form');
    if (finalForm) {
      finalForm.reset();
      finalForm.querySelectorAll('input, textarea, button').forEach(control => {
        control.disabled = false;
      });
    }
    document.getElementById('final-verdict-feedback')?.classList.add('hidden');
    document.getElementById('final-feedback-outcome')?.classList.add('hidden');
    document.getElementById('btn-return-home-after-failure')?.classList.add('hidden');
    document.getElementById('btn-open-final-results')?.classList.add('hidden');
    document.getElementById('final-evaluation-slide')?.classList.remove('hidden');
    document.getElementById('final-results-slide')?.classList.add('hidden');
    document.getElementById('final-court-ceremony')?.classList.add('hidden');
    document.getElementById('court-gavel-action')?.classList.remove('hidden');
    document.getElementById('gavel-knock-box')?.classList.add('hidden');
    document.getElementById('gavel-icon')?.classList.remove('gavel-striking');
    document.getElementById('judge-decree')?.classList.remove('visible');
    document.querySelectorAll('.knock-word').forEach(word => word.classList.remove('visible'));
    document.getElementById('btn-claim-award')?.classList.add('hidden');
    document.getElementById('forensic-closing-statement')?.classList.add('hidden');
    document.getElementById('award-certificate-container')?.classList.add('hidden');
    document.getElementById('stat-stage').textContent = 'Tahap 1';

    closeEvidenceBoard();
    renderEvidenceBoard();
    return true;
  }

  // ==========================================
  // EVENT LISTENERS INITIALIZATION
  // ==========================================
  function initEvents() {
    // Audio toggles
    const btnMusic = document.getElementById('btn-toggle-music');

    if (btnMusic) {
      btnMusic.addEventListener('click', async () => {
        const enabled = !state.audioEnabled;
        if (await setMusicEnabled(enabled)) {
          showToast(enabled ? '🎵 Musik latar Lumocase aktif' : 'Musik latar dinonaktifkan');
        }
      });
    }

    const btnSfx = document.getElementById('btn-toggle-sfx');
    const sfxLabel = document.getElementById('sfx-label');
    if (btnSfx) {
      btnSfx.addEventListener('click', () => {
        initAudioContext();
        state.sfxEnabled = !state.sfxEnabled;
        btnSfx.classList.toggle('active', state.sfxEnabled);
        sfxLabel.textContent = state.sfxEnabled ? 'SFX: AKTIF' : 'SFX: MATI';
        showToast(state.sfxEnabled ? '🔊 Efek suara aktif' : 'Efek suara dimatikan');
        soundFX.click();
      });
    }

    // Cover Start Button
    const btnStart = document.getElementById('btn-start-investigation');
    if (btnStart) {
      btnStart.addEventListener('click', handleCoverStart);
    }

    // Profile Save Button
    const btnSaveProfile = document.getElementById('btn-save-profile');
    const inputName = document.getElementById('detective-name-input');
    if (btnSaveProfile && inputName) {
      btnSaveProfile.addEventListener('click', () => {
        const val = inputName.value.trim();
        if (val) {
          state.detectiveName = val;
          try {
            localStorage.setItem('lumocase_detective_name', val);
          } catch (e) {}
          updateDetectiveNameUI();
          soundFX.saveStamp();
          showToast(`Lencana diperbarui: ${val}`);
        }
      });
    }

    // Play button in Dashboard & Open Case 1
    const btnPlayNow = document.getElementById('btn-play-now');
    const btnOpenCase1 = document.getElementById('btn-open-case-1');
    const startCaseFlow = () => {
      initAudioContext();
      soundFX.click();
      switchScreen('screen-briefing');
      showDialogue(0);
    };

    if (btnPlayNow) btnPlayNow.addEventListener('click', startCaseFlow);
    if (btnOpenCase1) btnOpenCase1.addEventListener('click', startCaseFlow);

    // Back to Beranda Button
    const btnBackBeranda = document.getElementById('btn-back-to-beranda');
    if (btnBackBeranda) {
      btnBackBeranda.addEventListener('click', () => {
        switchScreen('screen-beranda');
      });
    }

    // Dialogue Navigation
    const btnDiagNext = document.getElementById('btn-dialogue-next');
    const btnDiagPrev = document.getElementById('btn-dialogue-prev');
    const btnDiagSkip = document.getElementById('btn-dialogue-skip');
    const btnStartStages = document.getElementById('btn-start-stages');

    if (btnDiagNext) {
      btnDiagNext.addEventListener('click', () => {
        if (state.isTyping) {
          completeTypingInstantly();
        } else {
          showDialogue(state.dialogueIndex + 1);
        }
      });
    }

    if (btnDiagPrev) {
      btnDiagPrev.addEventListener('click', () => {
        showDialogue(state.dialogueIndex - 1);
      });
    }

    if (btnDiagSkip) {
      btnDiagSkip.addEventListener('click', () => {
        soundFX.click();
        switchScreen('screen-investigation');
        goToStage(1);
      });
    }

    if (btnStartStages) {
      btnStartStages.addEventListener('click', () => {
        soundFX.click();
        switchScreen('screen-investigation');
        goToStage(1);
      });
    }

    // Stage Tab Navigation
    document.querySelectorAll('.stage-nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const stageNum = btn.getAttribute('data-stage');
        goToStage(stageNum);
      });
    });

    const boardPanel = document.getElementById('evidence-board-panel');
    const boardToggle = document.getElementById('btn-toggle-evidence-board');
    const setEvidenceBoardOpen = isOpen => {
      if (!boardPanel || !boardToggle) return;
      if (isOpen) {
        lockEvidenceBoardPageScroll();
      }
      boardPanel.classList.toggle('hidden', !isOpen);
      boardToggle.setAttribute('aria-expanded', String(isOpen));
      document.body.classList.toggle('evidence-board-open', isOpen);
      if (isOpen) {
        renderEvidenceBoard();
      } else {
        unlockEvidenceBoardPageScroll();
      }
    };

    if (boardToggle) {
      boardToggle.addEventListener('click', () => {
        setEvidenceBoardOpen(boardPanel.classList.contains('hidden'));
      });
    }

    const closeBoard = document.getElementById('btn-close-evidence-board');
    if (closeBoard) closeBoard.addEventListener('click', () => setEvidenceBoardOpen(false));

    const openBoardFromCourt = document.getElementById('btn-open-evidence-from-court');
    if (openBoardFromCourt) openBoardFromCourt.addEventListener('click', () => setEvidenceBoardOpen(true));

    // Save each stage answer without evaluating it.
    for (let i = 1; i <= 5; i++) {
      const btnSave = document.getElementById(`btn-save-stage-${i}`);
      if (btnSave) {
        btnSave.addEventListener('click', () => {
          if (!saveStageAnswer(i, true)) return;
          const nextStage = btnSave.getAttribute('data-next-stage');
          if (nextStage) {
            goToStage(nextStage);
          }
        });
      }

      const textarea = document.getElementById(`input-stage-${i}`);
      if (textarea) {
        const entry = state.answers[i];
        if (entry && entry.answer) textarea.value = entry.answer;
        if (entry && entry.answer && entry.answer.trim()) {
          const status = document.getElementById(`status-stage-${i}`);
          if (status) status.textContent = 'Petunjuk berhasil dicatat.';
        }
        textarea.addEventListener('input', () => scheduleAnswerSave(i));
        textarea.addEventListener('blur', () => flushPendingAnswerSave(i));
      }
    }

    const flushAllPendingAnswerSaves = () => {
      for (let stage = 1; stage <= 5; stage++) {
        flushPendingAnswerSave(stage);
      }
    };
    window.addEventListener('pagehide', flushAllPendingAnswerSaves);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushAllPendingAnswerSaves();
        stopBgm();
        if (state.typewriterTimer) {
          clearInterval(state.typewriterTimer);
          state.typewriterTimer = null;
        }
      } else if (document.visibilityState === 'visible') {
        if (state.audioEnabled) {
          startBgm();
        }
        if (state.isTyping) {
          showDialogue(state.dialogueIndex);
        }
      }
    });

    const finalForm = document.getElementById('final-verdict-form');
    if (finalForm) {
      finalForm.addEventListener('submit', event => {
        event.preventDefault();
        if (!finalForm.reportValidity()) return;

        const claimInput = finalForm.querySelector('input[name="final-claim"]:checked');
        if (!claimInput) {
          showToast('Pilih salah satu keputusan sebelum mengirim.');
          return;
        }

        const answer = {
          claim: claimInput.value,
          evidence: document.getElementById('final-evidence').value.trim(),
          reasoning: document.getElementById('final-reasoning').value.trim()
        };
        const evaluation = evaluateFinalVerdict(answer.claim, answer.evidence, answer.reasoning);
        state.finalVerdict = Object.assign({}, answer, {
          claimText: evaluation.claimText,
          evaluation: evaluation,
          evaluatedAt: new Date().toISOString(),
          courtCeremonyComplete: false
        });

        if (!persistEvidenceBoard()) {
          state.finalVerdict = null;
          showToast('Keputusan belum tersimpan. Periksa penyimpanan browser lalu coba lagi.');
          return;
        }

        presentFinalEvaluation(evaluation);
        if (!evaluation.claimCorrect) {
          showToast('Putusan telah dikirim dan dievaluasi berdasarkan bukti.');
        }
      });
    }

    const btnAnnounceVerdict = document.getElementById('btn-announce-final-verdict');
    if (btnAnnounceVerdict) {
      btnAnnounceVerdict.addEventListener('click', handleAnnounceFinalVerdict);
    }

    // Claim Award Button
    const btnAward = document.getElementById('btn-claim-award');
    if (btnAward) {
      btnAward.addEventListener('click', handleClaimAward);
    }

    const btnOpenFinalResults = document.getElementById('btn-open-final-results');
    if (btnOpenFinalResults) {
      btnOpenFinalResults.addEventListener('click', showFinalResultsSlide);
    }

    const btnBackFinalEvaluation = document.getElementById('btn-back-final-evaluation');
    if (btnBackFinalEvaluation) {
      btnBackFinalEvaluation.addEventListener('click', () => showFinalEvaluationSlide());
    }

    // Certificate Print & Restart
    const btnPrint = document.getElementById('btn-print-certificate');
    if (btnPrint) {
      btnPrint.addEventListener('click', () => {
        printCaseDocument('certificate');
      });
    }

    const btnPrintForensicLetter = document.getElementById('btn-print-forensic-letter');
    if (btnPrintForensicLetter) {
      btnPrintForensicLetter.addEventListener('click', () => {
        printCaseDocument('forensic-letter');
      });
    }

    const btnReopenForensicLetter = document.getElementById('btn-reopen-forensic-letter');
    if (btnReopenForensicLetter) {
      btnReopenForensicLetter.addEventListener('click', () => {
        const letter = document.getElementById('forensic-closing-statement');
        if (!letter) return;
        letter.classList.remove('hidden');
        letter.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    const returnHomeAfterReset = () => {
      if (!resetCaseProgress()) return;
      soundFX.click();
      switchScreen('screen-beranda');
      showToast('Progres kasus dibersihkan. Selamat datang kembali di beranda.');
    };

    const btnRestart = document.getElementById('btn-restart-investigation');
    if (btnRestart) btnRestart.addEventListener('click', returnHomeAfterReset);

    const btnReturnHomeAfterFailure = document.getElementById('btn-return-home-after-failure');
    if (btnReturnHomeAfterFailure) {
      btnReturnHomeAfterFailure.addEventListener('click', returnHomeAfterReset);
    }

    const btnReviewCase = document.getElementById('btn-review-case');
    if (btnReviewCase) {
      btnReviewCase.addEventListener('click', () => {
        soundFX.click();
        goToStage(1);
      });
    }

    // Initial UI Setup
    updateDetectiveNameUI();
    syncMusicControls();
    renderEvidenceBoard();
    if (state.finalVerdict && state.finalVerdict.evaluation) {
      const savedVerdict = state.finalVerdict;
      const claimInput = document.querySelector(`input[name="final-claim"][value="${savedVerdict.claim}"]`);
      if (claimInput) claimInput.checked = true;
      document.getElementById('final-evidence').value = savedVerdict.evidence || '';
      document.getElementById('final-reasoning').value = savedVerdict.reasoning || '';
      presentFinalEvaluation(savedVerdict.evaluation);
    }
  }

  window.LUMOCASE_APP = {
    getDetectiveName: () => state.detectiveName || 'Detektif Medis',
    initializeAudio: initAudioContext,
    lockPageScroll: lockEvidenceBoardPageScroll,
    playAwardFanfare: () => soundFX.awardFanfare(),
    playClick: () => soundFX.click(),
    playGavel: () => soundFX.gavelBang(),
    showToast,
    switchScreen,
    unlockPageScroll: unlockEvidenceBoardPageScroll
  };

  // DOM Ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEvents);
  } else {
    initEvents();
  }

})();
