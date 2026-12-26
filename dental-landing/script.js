const STORAGE_KEY = 'lumina-demo-appointments';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.documentElement.classList.add('js');

const form = document.querySelector('#appointment-form');
const serviceSelect = document.querySelector('#service');
const dateInput = document.querySelector('#date');
const phoneInput = document.querySelector('#phone');
const timeFieldset = document.querySelector('#time-fieldset');
const timeSlots = document.querySelector('#time-slots');
const timeError = document.querySelector('#time-error');
const formStatus = document.querySelector('#form-status');
const dialog = document.querySelector('#confirmation-dialog');
const downloadCalendarButton = document.querySelector('#download-calendar');
let currentAppointment = null;

const pad = (value) => String(value).padStart(2, '0');

function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function fromISODate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(value, includeYear = true) {
  const formatted = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(includeYear ? { year: 'numeric' } : {}),
  }).format(fromISODate(value));

  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function getAppointments() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

const today = new Date();
today.setHours(0, 0, 0, 0);
const maximumDate = new Date(today);
maximumDate.setDate(maximumDate.getDate() + 60);
dateInput.min = toISODate(today);
dateInput.max = toISODate(maximumDate);

function renderTimeSlots() {
  timeSlots.replaceChildren();
  timeSlots.classList.remove('has-error');
  timeError.textContent = '';
  dateInput.setCustomValidity('');

  if (!dateInput.value) {
    timeFieldset.disabled = true;
    const hint = document.createElement('p');
    hint.className = 'field-hint';
    hint.textContent = 'Primero elige una fecha para ver la disponibilidad.';
    timeSlots.append(hint);
    return;
  }

  const selectedDate = fromISODate(dateInput.value);
  const day = selectedDate.getDay();

  if (day === 0) {
    timeFieldset.disabled = true;
    dateInput.setCustomValidity('Los domingos la clínica está cerrada. Elige otra fecha.');
    const message = document.createElement('p');
    message.className = 'field-error';
    message.textContent = 'Los domingos estamos cerrados. Selecciona otro día.';
    timeSlots.append(message);
    return;
  }

  timeFieldset.disabled = false;
  const weekdaySlots = ['09:00', '09:45', '10:30', '11:15', '12:00', '16:00', '16:45', '17:30', '18:15', '19:00'];
  const saturdaySlots = ['09:00', '09:45', '10:30', '11:15', '12:00'];
  const allSlots = day === 6 ? saturdaySlots : weekdaySlots;
  const bookedSlots = new Set(
    getAppointments()
      .filter((appointment) => appointment.date === dateInput.value)
      .map((appointment) => appointment.time),
  );
  const availableSlots = allSlots.filter((slot) => !bookedSlots.has(slot));

  if (availableSlots.length === 0) {
    timeFieldset.disabled = true;
    const message = document.createElement('p');
    message.className = 'field-hint';
    message.textContent = 'No quedan horarios para este día. Prueba con otra fecha.';
    timeSlots.append(message);
    return;
  }

  availableSlots.forEach((slot, index) => {
    const label = document.createElement('label');
    label.className = 'time-slot';

    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'time';
    input.value = slot;
    input.required = index === 0;
    input.setAttribute('aria-label', `Seleccionar las ${slot}`);

    const text = document.createElement('span');
    text.textContent = slot;

    label.append(input, text);
    timeSlots.append(label);
  });
}

dateInput.addEventListener('change', () => {
  renderTimeSlots();
  if (dateInput.value) {
    dateInput.reportValidity();
  }
});

timeSlots.addEventListener('change', () => {
  timeError.textContent = '';
  timeSlots.classList.remove('has-error');
  formStatus.textContent = '';
});

phoneInput.addEventListener('input', () => {
  phoneInput.setCustomValidity('');
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  formStatus.textContent = '';
  timeError.textContent = '';
  timeSlots.classList.remove('has-error');

  const phoneDigits = phoneInput.value.replace(/\D/g, '');
  if (phoneDigits.length < 9 || phoneDigits.length > 15) {
    phoneInput.setCustomValidity('Introduce un teléfono válido de 9 a 15 dígitos.');
  } else {
    phoneInput.setCustomValidity('');
  }

  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const data = new FormData(form);
  const selectedTime = data.get('time');

  if (!selectedTime) {
    timeError.textContent = 'Selecciona una hora para continuar.';
    timeSlots.classList.add('has-error');
    timeSlots.querySelector('input')?.focus();
    return;
  }

  const appointment = {
    id: `LM-${Date.now().toString(36).slice(-6).toUpperCase()}`,
    service: String(data.get('service')),
    name: String(data.get('name')).trim(),
    phone: String(data.get('phone')).trim(),
    email: String(data.get('email')).trim(),
    date: String(data.get('date')),
    time: String(selectedTime),
    notes: String(data.get('notes') || '').trim(),
    createdAt: new Date().toISOString(),
    status: 'Pendiente de confirmación',
  };

  const appointments = getAppointments();
  const isDuplicate = appointments.some(
    (item) => item.date === appointment.date && item.time === appointment.time,
  );

  if (isDuplicate) {
    formStatus.textContent = 'Ese horario acaba de ocuparse en este dispositivo. Elige otro.';
    renderTimeSlots();
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...appointments, appointment]));
  } catch {
    formStatus.textContent = 'No se pudo guardar la demo. Revisa los permisos de almacenamiento del navegador.';
    return;
  }

  currentAppointment = appointment;
  showConfirmation(appointment);
  form.reset();
  phoneInput.setCustomValidity('');
  dateInput.setCustomValidity('');
  renderTimeSlots();
});

function showConfirmation(appointment) {
  const firstName = appointment.name.split(/\s+/)[0];
  document.querySelector('#confirmation-title').textContent = `¡Gracias, ${firstName}!`;
  document.querySelector('#confirmation-message').textContent = 'Tu solicitud de demostración se ha guardado correctamente en este navegador.';
  document.querySelector('#summary-service').textContent = appointment.service;
  document.querySelector('#summary-date').textContent = formatDate(appointment.date);
  document.querySelector('#summary-time').textContent = `${appointment.time} h`;
  document.querySelector('#summary-name').textContent = appointment.name;
  document.querySelector('#confirmation-reference').textContent = `Referencia de demo: ${appointment.id} · Pendiente de confirmación`;
  dialog.showModal();
}

document.querySelectorAll('[data-close-dialog]').forEach((button) => {
  button.addEventListener('click', () => dialog.close());
});

dialog.addEventListener('click', (event) => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  const isInside = event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom;
  if (!isInside) dialog.close();
});

function escapeICS(value) {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function toICSDate(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

downloadCalendarButton.addEventListener('click', () => {
  if (!currentAppointment) return;

  const [year, month, day] = currentAppointment.date.split('-').map(Number);
  const [hours, minutes] = currentAppointment.time.split(':').map(Number);
  const start = new Date(year, month - 1, day, hours, minutes);
  const end = new Date(start.getTime() + 45 * 60 * 1000);
  const description = `Solicitud de demostración ${currentAppointment.id}. Estado: pendiente de confirmación. La clínica no recibirá esta cita.`;
  const calendar = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Lumina Dental//Demo//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${currentAppointment.id}@lumina-demo.local`,
    `DTSTAMP:${toICSDate(new Date())}`,
    `DTSTART:${toICSDate(start)}`,
    `DTEND:${toICSDate(end)}`,
    `SUMMARY:${escapeICS(`Cita demo · ${currentAppointment.service}`)}`,
    `LOCATION:${escapeICS('Lumina Dental · Calle de Alcalá 128, Madrid')}`,
    `DESCRIPTION:${escapeICS(description)}`,
    'STATUS:TENTATIVE',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([calendar], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cita-lumina-${currentAppointment.date}.ics`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.querySelectorAll('[data-service]').forEach((button) => {
  button.addEventListener('click', () => {
    serviceSelect.value = button.dataset.service;
    document.querySelector('#citas').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    const bookingCard = document.querySelector('#booking-card');
    bookingCard.classList.add('is-highlighted');
    window.setTimeout(() => bookingCard.classList.remove('is-highlighted'), 1400);
    window.setTimeout(() => serviceSelect.focus({ preventScroll: true }), reducedMotion ? 0 : 650);
  });
});

const menuToggle = document.querySelector('#menu-toggle');
const mainNav = document.querySelector('#main-nav');
const menuIcon = document.querySelector('#menu-icon');

function closeMenu() {
  mainNav.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Abrir menú');
  menuIcon.setAttribute('href', '#icon-menu');
}

menuToggle.addEventListener('click', () => {
  const willOpen = !mainNav.classList.contains('is-open');
  mainNav.classList.toggle('is-open', willOpen);
  menuToggle.setAttribute('aria-expanded', String(willOpen));
  menuToggle.setAttribute('aria-label', willOpen ? 'Cerrar menú' : 'Abrir menú');
  menuIcon.setAttribute('href', willOpen ? '#icon-close' : '#icon-menu');
});

mainNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenu();
});

document.addEventListener('click', (event) => {
  if (!event.target.closest('.header-inner')) closeMenu();
});

window.addEventListener('resize', () => {
  if (window.innerWidth > 900) closeMenu();
});

const header = document.querySelector('#site-header');
function updateHeader() {
  header.classList.toggle('is-scrolled', window.scrollY > 12);
}
window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

const revealElements = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !reducedMotion) {
  const observer = new IntersectionObserver(
    (entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -35px' },
  );
  revealElements.forEach((element) => observer.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add('is-visible'));
}

document.querySelectorAll('.faq-list details').forEach((detail) => {
  detail.addEventListener('toggle', () => {
    if (!detail.open) return;
    document.querySelectorAll('.faq-list details').forEach((other) => {
      if (other !== detail) other.open = false;
    });
  });
});

document.querySelector('#current-year').textContent = new Date().getFullYear();
renderTimeSlots();
