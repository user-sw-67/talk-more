document.addEventListener('DOMContentLoaded', () => {

  // Шапка получает фон, когда страница прокручена — так меню не сливается с контентом
  const header = document.getElementById('header');
  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 20);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Мобильное меню: открываем по бургеру, закрываем по ссылке, оверлею или ресайзу
  const burgerBtn = document.getElementById('burger-btn');
  const navMenu = document.getElementById('nav-menu');
  const navOverlay = document.getElementById('nav-overlay');

  // Блокируем прокрутку страницы на время открытого меню или модалки
  function lockScroll() {
    document.documentElement.classList.add('no-scroll');
    document.body.classList.add('no-scroll');
  }

  function unlockScroll() {
    document.documentElement.classList.remove('no-scroll');
    document.body.classList.remove('no-scroll');
  }

  function openMenu() {
    navMenu.classList.add('is-open');
    burgerBtn.classList.add('is-active');
    burgerBtn.setAttribute('aria-expanded', 'true');
    lockScroll();
    if (navOverlay) navOverlay.classList.add('is-open');
  }

  function closeMenu() {
    burgerBtn.classList.remove('is-active');
    burgerBtn.setAttribute('aria-expanded', 'false');
    navMenu.classList.remove('is-open');
    unlockScroll();
    if (navOverlay) navOverlay.classList.remove('is-open');
  }

  burgerBtn.addEventListener('click', () => {
    if (navMenu.classList.contains('is-open')) closeMenu();
    else openMenu();
  });

  navMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Клик по затемнённому фону и Escape тоже закрывают меню
  if (navOverlay) {
    navOverlay.addEventListener('click', closeMenu);
  }

  const navClose = document.getElementById('nav-close');
  if (navClose) {
    navClose.addEventListener('click', closeMenu);
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 900 && navMenu.classList.contains('is-open')) closeMenu();
  });

  // Плавное появление блоков при скролле. Как только элемент показался — перестаём за ним следить
  const revealItems = document.querySelectorAll('.reveal');
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealItems.forEach(item => revealObserver.observe(item));

  // Счётчики в hero. data-decimal="1" означает, что число надо поделить на 10 (например 49 -> 4.9)
  const counters = document.querySelectorAll('.stat__num');

  function animateCounter(el) {
    const target = Number(el.dataset.target);
    const isDecimal = el.dataset.decimal === '1';
    const finalValue = isDecimal ? target / 10 : target;
    const duration = 1400;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      // easeOutCubic — быстрый старт и мягкое торможение в конце
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = finalValue * eased;

      if (isDecimal) {
        el.textContent = value.toFixed(1).replace('.', ',');
      } else {
        el.textContent = Math.round(value).toLocaleString('ru-RU');
      }

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = isDecimal
          ? finalValue.toFixed(1).replace('.', ',')
          : finalValue.toLocaleString('ru-RU');
      }
    }

    requestAnimationFrame(tick);
  }

  const counterObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.6 });

  counters.forEach(counter => counterObserver.observe(counter));

  // Бегущая строка. Дублируем надписи так, чтобы один блок был шире экрана —
  // тогда на любой ширине нет пустых дыр, а второй такой же блок делает прокрутку бесшовной
  const marqueeBox = document.querySelector('.marquee');
  const marqueeTrack = document.getElementById('marquee-track');
  const marqueePhrases = [
    'Cambridge CELTA',
    'IELTS 8.5',
    'Разговорные клубы 24/7',
    'Носители языка',
    'CEFR A1–C2',
    'Персональный подход'
  ];

  function buildMarquee() {
    const baseGroup = marqueeTrack ? marqueeTrack.querySelector('.marquee__group') : null;
    if (!baseGroup || !marqueeBox) return;

    const setHTML = marqueePhrases
      .map(phrase => `<span>${phrase}</span><span class="marquee__dot" aria-hidden="true">•</span>`)
      .join('');

    // Сначала меряем один набор, чтобы понять, сколько копий влезет в экран
    baseGroup.innerHTML = setHTML;
    const setWidth = baseGroup.scrollWidth || 1;
    const viewport = marqueeBox.clientWidth || window.innerWidth;
    const copies = Math.max(1, Math.ceil(viewport / setWidth));

    baseGroup.innerHTML = setHTML.repeat(copies);
    const groupWidth = baseGroup.scrollWidth || 1;

    // Оставляем ровно два одинаковых блока: анимация сдвига на -50% даёт идеальный цикл
    marqueeTrack.querySelectorAll('.marquee__group').forEach((group, index) => {
      if (index > 0) group.remove();
    });

    const clone = baseGroup.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    marqueeTrack.appendChild(clone);

    // Скорость постоянная, поэтому длительность зависит от ширины блока
    const speed = 60;
    marqueeTrack.style.animationDuration = `${groupWidth / speed}s`;
  }

  buildMarquee();

  // Шрифты могут изменить ширину текста — пересобираем после их загрузки
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(buildMarquee);
  }

  let marqueeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(marqueeTimer);
    marqueeTimer = setTimeout(buildMarquee, 180);
  });

  // Данные каталога курсов. category используется для фильтра, остальное — для карточки и модалки
  const courses = [
    {
      id: 'speaking',
      category: 'speaking',
      tag: 'Хит',
      level: 'A2 – C1',
      title: 'Разговорный английский',
      desc: 'Убираем языковой барьер и учимся говорить свободно на повседневные темы — от кофе с коллегами до путешествий.',
      duration: '3–6 месяцев',
      format: 'Мини-группа / индивидуально',
      price: '1 600 ₽',
      priceNote: 'за урок',
      chips: ['70% практики речи', 'Разговорные клубы', 'Носители'],
      features: [
        'Живые диалоги на каждом уроке',
        'Разбор реальных ситуаций из жизни',
        'Ежедневные разговорные клубы с носителями',
        'Персональный план по темам и целям'
      ]
    },
    {
      id: 'business',
      category: 'business',
      tag: 'Карьера',
      level: 'B1 – C1',
      title: 'Бизнес-английский',
      desc: 'Переговоры, презентации, переписка и собеседования. Английский, который помогает расти в карьере.',
      duration: '4–8 месяцев',
      format: 'Мини-группа / индивидуально',
      price: '1 900 ₽',
      priceNote: 'за урок',
      chips: ['Переговоры', 'Презентации', 'CV и интервью'],
      features: [
        'Деловая лексика и устойчивые выражения',
        'Тренировка переговоров и презентаций',
        'Разбор кейсов из вашей индустрии',
        'Подготовка к собеседованию на английском'
      ]
    },
    {
      id: 'exam',
      category: 'exam',
      tag: 'Экзамены',
      level: 'B2 – C2',
      title: 'Подготовка к IELTS / TOEFL',
      desc: 'Стратегия по каждой секции, пробные тесты и работа над слабыми местами. Средний результат учеников — 7.5.',
      duration: '2–4 месяца',
      format: 'Индивидуально / мини-группа',
      price: '2 400 ₽',
      priceNote: 'за урок',
      chips: ['Пробные тесты', 'Writing review', 'Speaking mock'],
      features: [
        'Полный разбор формата экзамена',
        'Пробные тесты с обратной связью',
        'Проверка эссе по критериям экзамена',
        'Тренировка Speaking с экзаменатором'
      ]
    },
    {
      id: 'kids',
      category: 'kids',
      tag: '6–14 лет',
      level: 'Beginner – B1',
      title: 'Английский для детей',
      desc: 'Игровой формат, мультики, песни и мини-проекты. Ребёнок учится с интересом, а не из-под палки.',
      duration: '6–12 месяцев',
      format: 'Мини-группа',
      price: '1 200 ₽',
      priceNote: 'за урок',
      chips: ['Игровой формат', 'Мини-группы', 'Отчёты родителям'],
      features: [
        'Уроки в игровой и наглядной форме',
        'Группы по возрасту и уровню',
        'Ежемесячные отчёты о прогрессе',
        'Домашние задания в приложении'
      ]
    },
    {
      id: 'it',
      category: 'business',
      tag: 'IT',
      level: 'B1 – C1',
      title: 'IT-английский',
      desc: 'Дейли, ревью, документация и собеседования в международных IT-командах. Лексика, которая реально нужна.',
      duration: '3–6 месяцев',
      format: 'Мини-группа / индивидуально',
      price: '1 900 ₽',
      priceNote: 'за урок',
      chips: ['Tech-лексика', 'Собеседования', 'Носители'],
      features: [
        'Лексика разработки, продукта и аналитики',
        'Тренировка стендапов и код-ревью',
        'Подготовка к техническому интервью',
        'Практика письменной коммуникации'
      ]
    },
    {
      id: 'travel',
      category: 'speaking',
      tag: 'Путешествия',
      level: 'A1 – B1',
      title: 'Английский для путешествий',
      desc: 'Аэропорт, отель, рестораны и спонтанные разговоры. Уверенность в поездках с первого урока.',
      duration: '1–3 месяца',
      format: 'Мини-группа',
      price: '1 400 ₽',
      priceNote: 'за урок',
      chips: ['Быстрый старт', 'Реальные ситуации', 'Аудирование'],
      features: [
        'Сценарии из реальных поездок',
        'Разбор типичных диалогов',
        'Тренировка понимания на слух',
        'Полезные фразы-выручалочки'
      ]
    }
  ];

  const coursesGrid = document.getElementById('courses-grid');
  const filterButtons = document.querySelectorAll('.filter__btn');

  // Рисуем карточки. Фильтр "all" показывает всё, иначе сверяем category
  function renderCourses(filter = 'all') {
    const visible = filter === 'all'
      ? courses
      : courses.filter(course => course.category === filter);

    coursesGrid.innerHTML = visible.map(course => `
      <article class="course-card" data-course-id="${course.id}">
        <div class="course-card__top">
          <span class="course-card__tag">${course.tag}</span>
          <span class="course-card__level">${course.level}</span>
        </div>
        <h3 class="course-card__title">${course.title}</h3>
        <p class="course-card__desc">${course.desc}</p>
        <div class="course-card__meta">
          ${course.chips.map(chip => `<span class="course-card__chip">${chip}</span>`).join('')}
        </div>
        <div class="course-card__footer">
          <div class="course-card__price">
            <strong>${course.price}</strong>
            <span>${course.priceNote}</span>
          </div>
          <button type="button" class="course-card__btn" data-open-course="${course.id}">Подробнее</button>
        </div>
      </article>
    `).join('');
  }

  renderCourses();

  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      renderCourses(btn.dataset.filter);
    });
  });

  // Модалка курса: заполняем поля данными выбранного курса
  const courseBadge = document.getElementById('course-badge');
  const courseTitle = document.getElementById('course-title');
  const courseDesc = document.getElementById('course-desc');
  const courseLevel = document.getElementById('course-level');
  const courseDuration = document.getElementById('course-duration');
  const courseFormat = document.getElementById('course-format');
  const coursePrice = document.getElementById('course-price');
  const courseFeatures = document.getElementById('course-features');

  function openCourseModal(courseId) {
    const course = courses.find(item => item.id === courseId);
    if (!course) return;

    courseBadge.textContent = course.tag;
    courseTitle.textContent = course.title;
    courseDesc.textContent = course.desc;
    courseLevel.textContent = course.level;
    courseDuration.textContent = course.duration;
    courseFormat.textContent = course.format;
    coursePrice.textContent = `${course.price} ${course.priceNote}`;
    courseFeatures.innerHTML = course.features.map(feature => `<li>${feature}</li>`).join('');

    openModal('modal-course');
  }

  coursesGrid.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-open-course]');
    if (btn) openCourseModal(btn.dataset.openCourse);
  });

  // Калькулятор стоимости. Цена урока зависит от формата, дальше считаем уроки и скидку за срок
  const calcFormats = document.querySelectorAll('.calc__format');
  const perWeekInput = document.getElementById('calc-perweek');
  const monthsInput = document.getElementById('calc-months');
  const perWeekValue = document.getElementById('calc-perweek-val');
  const monthsValue = document.getElementById('calc-months-val');
  const totalEl = document.getElementById('calc-total');
  const perLessonEl = document.getElementById('calc-perlesson');
  const lessonsEl = document.getElementById('calc-lessons');
  const discountEl = document.getElementById('calc-discount');
  const savingEl = document.getElementById('calc-saving');

  let lessonPrice = 1100;

  // Подкрашиваем залитую часть ползунка через CSS-переменную --fill
  function paintRange(input) {
    const min = Number(input.min);
    const max = Number(input.max);
    const percent = ((Number(input.value) - min) / (max - min)) * 100;
    input.style.setProperty('--fill', `${percent}%`);
  }

  function formatMoney(value) {
    return `${Math.round(value).toLocaleString('ru-RU')} ₽`;
  }

  function updateCalculator() {
    const perWeek = Number(perWeekInput.value);
    const months = Number(monthsInput.value);

    perWeekValue.textContent = perWeek;
    monthsValue.textContent = months;
    paintRange(perWeekInput);
    paintRange(monthsInput);

    const totalLessons = perWeek * 4 * months;
    // Скидка растёт вместе со сроком: от 3 месяцев — 10%, от 6 — 15%
    let discount = 0;
    if (months >= 6) discount = 0.15;
    else if (months >= 3) discount = 0.1;

    const basePrice = lessonPrice * totalLessons;
    const saving = basePrice * discount;
    const total = basePrice - saving;

    perLessonEl.textContent = formatMoney(lessonPrice);
    lessonsEl.textContent = totalLessons;
    discountEl.textContent = `${Math.round(discount * 100)}%`;
    savingEl.textContent = formatMoney(saving);
    totalEl.textContent = formatMoney(total);
  }

  calcFormats.forEach(btn => {
    btn.addEventListener('click', () => {
      calcFormats.forEach(b => {
        b.classList.remove('is-active');
        b.setAttribute('aria-checked', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-checked', 'true');
      lessonPrice = Number(btn.dataset.price);
      updateCalculator();
    });
  });

  perWeekInput.addEventListener('input', updateCalculator);
  monthsInput.addEventListener('input', updateCalculator);
  updateCalculator();

  // Аккордеон FAQ: открыт всегда только один пункт
  const accordionItems = document.querySelectorAll('.accordion__item');

  accordionItems.forEach(item => {
    const trigger = item.querySelector('.accordion__trigger');

    trigger.addEventListener('click', () => {
      const wasOpen = item.classList.contains('is-open');

      accordionItems.forEach(other => {
        other.classList.remove('is-open');
        other.querySelector('.accordion__trigger').setAttribute('aria-expanded', 'false');
      });

      if (!wasOpen) {
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // Кастомный выпадающий список в форме
  const selects = document.querySelectorAll('[data-select]');

  selects.forEach(select => {
    const trigger = select.querySelector('.select__trigger');
    const valueEl = select.querySelector('.select__value');
    const hiddenInput = select.querySelector('input[type="hidden"]');
    const options = select.querySelectorAll('.select__option');

    trigger.addEventListener('click', (event) => {
      event.stopPropagation();
      selects.forEach(other => {
        if (other !== select) other.classList.remove('is-open');
      });
      const isOpen = select.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(isOpen));
    });

    options.forEach(option => {
      option.addEventListener('click', () => {
        options.forEach(o => o.classList.remove('is-selected'));
        option.classList.add('is-selected');
        valueEl.textContent = option.textContent;
        hiddenInput.value = option.dataset.value;
        select.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
      });
    });
  });

  document.addEventListener('click', () => {
    selects.forEach(select => {
      select.classList.remove('is-open');
      select.querySelector('.select__trigger').setAttribute('aria-expanded', 'false');
    });
  });

  // Маска телефона: оставляем только цифры и приводим к виду +7 (999) 123-45-67
  function maskPhone(input) {
    input.addEventListener('input', () => {
      let digits = input.value.replace(/\D/g, '');
      if (!digits) {
        input.value = '';
        return;
      }

      // 8 в начале меняем на 7, а если номер начали не с 7 — добавляем семёрку сами
      if (digits[0] === '8') digits = '7' + digits.slice(1);
      else if (digits[0] !== '7') digits = '7' + digits;
      digits = digits.slice(0, 11);

      let formatted = '+7';
      if (digits.length > 1) formatted += ' (' + digits.slice(1, 4);
      if (digits.length >= 5) formatted += ') ' + digits.slice(4, 7);
      if (digits.length >= 8) formatted += '-' + digits.slice(7, 9);
      if (digits.length >= 10) formatted += '-' + digits.slice(9, 11);

      input.value = formatted;
    });
  }

  document.querySelectorAll('input[type="tel"]').forEach(maskPhone);

  // Общая проверка поля: возвращает true, если всё ок, и подсвечивает ошибку при проблеме
  function validateField(input, isValid) {
    const field = input.closest('.field');
    if (!field) return isValid;
    field.classList.toggle('is-invalid', !isValid);
    return isValid;
  }

  const leadForm = document.getElementById('lead-form');
  const leadSuccess = document.getElementById('lead-success');

  leadForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const nameInput = document.getElementById('lead-name');
    const phoneInput = document.getElementById('lead-phone');
    const consent = document.getElementById('lead-consent');

    const nameOk = validateField(nameInput, nameInput.value.trim().length >= 2);
    const phoneOk = validateField(phoneInput, phoneInput.value.replace(/\D/g, '').length === 11);
    const consentOk = consent.checked;

    if (!consentOk) consent.closest('.checkbox').style.color = 'var(--coral)';

    if (nameOk && phoneOk && consentOk) {
      leadSuccess.hidden = false;
      leadForm.querySelector('button[type="submit"]').style.display = 'none';
      leadForm.reset();
    }
  });

  // Снимаем ошибку, как только пользователь начал исправлять поле
  leadForm.querySelectorAll('input').forEach(input => {
    input.addEventListener('input', () => {
      input.closest('.field')?.classList.remove('is-invalid');
      const checkbox = input.closest('.checkbox');
      if (checkbox) checkbox.style.color = '';
    });
  });

  const trialForm = document.getElementById('trial-form');
  const trialSuccess = document.getElementById('trial-success');

  trialForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const nameInput = document.getElementById('trial-name');
    const phoneInput = document.getElementById('trial-phone');

    const nameOk = validateField(nameInput, nameInput.value.trim().length >= 2);
    const phoneOk = validateField(phoneInput, phoneInput.value.replace(/\D/g, '').length === 11);

    if (nameOk && phoneOk) {
      trialSuccess.hidden = false;
      trialForm.querySelector('button[type="submit"]').style.display = 'none';
      trialForm.reset();
      setTimeout(() => closeAllModals(), 2600);
    }
  });

  trialForm.querySelectorAll('input').forEach(input => {
    input.addEventListener('input', () => {
      input.closest('.field')?.classList.remove('is-invalid');
    });
  });

  // Управление модалками: открытие по data-open-modal, закрытие по крестику/фону/Escape
  const modals = document.querySelectorAll('.modal');

  function openModal(id) {
    closeMenu();
    modals.forEach(modal => {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
    });

    const target = document.getElementById(id);
    if (target) {
      // Пробное окно переиспользуется, поэтому каждый раз возвращаем форму в исходное состояние
      if (id === 'modal-trial') {
        trialSuccess.hidden = true;
        trialForm.querySelector('button[type="submit"]').style.display = '';
      }
      target.classList.add('is-open');
      target.setAttribute('aria-hidden', 'false');
      lockScroll();
    }
  }

  function closeAllModals() {
    modals.forEach(modal => {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
    });
    unlockScroll();
  }

  // Кнопка "Записаться на этот курс" лежит внутри модалки курса — переключаем окна без закрытия body-scroll
  document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-open-modal]');
    if (opener) openModal(opener.dataset.openModal);
  });

  document.querySelectorAll('[data-close-modal]').forEach(el => {
    el.addEventListener('click', closeAllModals);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeAllModals();
  });

});
