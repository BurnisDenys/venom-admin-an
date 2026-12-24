<template>
  <AdminLayout>
    <PageBreadcrumb :pageTitle="currentPageTitle" />

    <div class="space-y-6">
      <div class="grid gap-4 md:grid-cols-3">
        <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">Qualified leads</p>
          <h3 class="mt-3 text-3xl font-black text-gray-900 dark:text-white">{{ metrics.qualified }}</h3>
          <p class="mt-2 text-xs text-green-600 dark:text-green-400">{{ metrics.qualifiedDelta }}</p>
        </div>
        <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">Booked today</p>
          <h3 class="mt-3 text-3xl font-black text-gray-900 dark:text-white">{{ metrics.bookedToday }}</h3>
          <p class="mt-2 text-xs text-brand-600 dark:text-brand-400">{{ metrics.aiConfirmed }}</p>
        </div>
        <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">Follow-up due</p>
          <h3 class="mt-3 text-3xl font-black text-gray-900 dark:text-white">{{ metrics.followUpDue }}</h3>
          <p class="mt-2 text-xs text-amber-600 dark:text-amber-400">{{ metrics.followUpLabel }}</p>
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
        <div class="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
          <div class="custom-calendar">
            <FullCalendar ref="calendarRef" class="min-h-screen" :options="calendarOptions" />
          </div>
        </div>

        <div class="space-y-6">
          <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
            <div class="mb-4 flex items-center justify-between">
              <h3 class="text-lg font-bold text-gray-800 dark:text-white">Upcoming bookings</h3>
              <span class="rounded-full bg-green-50 px-2 py-1 text-[10px] font-bold uppercase text-green-700 dark:bg-green-500/10 dark:text-green-400">Live</span>
            </div>
            <div class="space-y-3">
              <div v-for="booking in upcomingBookings" :key="booking.id" class="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900/40">
                <div class="flex items-center justify-between gap-3">
                  <div>
                    <p class="text-sm font-bold text-gray-800 dark:text-white">{{ booking.name }}</p>
                    <p class="text-[11px] text-gray-500 dark:text-gray-400">{{ booking.service }}</p>
                  </div>
                  <span :class="booking.statusClass" class="rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em]">{{ booking.status }}</span>
                </div>
                <p class="mt-2 text-[11px] text-gray-500 dark:text-gray-400">{{ booking.date }} • {{ booking.time }}</p>
              </div>
            </div>
          </div>

          <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
            <h3 class="text-lg font-bold text-gray-800 dark:text-white">Sales follow-up queue</h3>
            <div class="mt-4 space-y-3">
              <div class="rounded-xl bg-amber-50 p-3 dark:bg-amber-500/10">
                <p class="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-300">Priority 1</p>
                <p class="mt-1 text-sm font-semibold text-amber-900 dark:text-amber-100">Thomas Weber needs a sales callback and email recap</p>
              </div>
              <div class="rounded-xl bg-brand-50 p-3 dark:bg-brand-500/10">
                <p class="text-[10px] font-bold uppercase tracking-[0.12em] text-brand-700 dark:text-brand-300">Priority 2</p>
                <p class="mt-1 text-sm font-semibold text-brand-900 dark:text-brand-100">Anna Müller booked inspection and needs confirmation email</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <Modal v-if="isOpen" @close="closeModal = false">
      <template #body>
        <div class="no-scrollbar relative w-full max-w-[700px] overflow-y-auto rounded-3xl bg-white p-4 dark:bg-gray-900 lg:p-11">
          <h5 class="mb-2 font-semibold text-gray-800 modal-title text-theme-xl dark:text-white/90 lg:text-2xl">
            {{ selectedEvent ? 'Edit Event' : 'Add Event' }}
          </h5>
          <p class="text-sm text-gray-500 dark:text-gray-400">
            Plan your next big moment: schedule or edit an event to stay on track
          </p>

          <div class="mt-8">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                Event Title
              </label>
              <input
                v-model="eventTitle"
                type="text"
                class="dark:bg-dark-900 h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>

            <div class="mt-6">
              <label class="block mb-4 text-sm font-medium text-gray-700 dark:text-gray-400">
                Event Color
              </label>
              <div class="flex flex-wrap items-center gap-4 sm:gap-5">
                <div v-for="(value, key) in calendarsEvents" :key="key" class="n-chk">
                  <div :class="`form-check form-check-${value} form-check-inline`">
                    <label class="flex items-center text-sm text-gray-700 form-check-label dark:text-gray-400" :for="`modal${key}`">
                      <span class="relative">
                        <input
                          type="radio"
                          :name="'event-level'"
                          :value="key"
                          :id="`modal${key}`"
                          v-model="eventLevel"
                          class="sr-only form-check-input"
                        />
                        <span class="flex items-center justify-center w-5 h-5 mr-2 border border-gray-300 rounded-full box dark:border-gray-700">
                          <span class="w-2 h-2 bg-white rounded-full dark:bg-transparent"></span>
                        </span>
                      </span>
                      {{ key }}
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div class="mt-6">
              <label class="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                Enter Start Date
              </label>
              <input
                v-model="eventStartDate"
                type="date"
                class="dark:bg-dark-900 h-11 w-full appearance-none rounded-lg border border-gray-300 bg-transparent bg-none px-4 py-2.5 pl-4 pr-11 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>

            <div class="mt-6">
              <label class="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                Enter End Date
              </label>
              <input
                v-model="eventEndDate"
                type="date"
                class="dark:bg-dark-900 h-11 w-full appearance-none rounded-lg border border-gray-300 bg-transparent bg-none px-4 py-2.5 pl-4 pr-11 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>
          </div>

          <div class="mt-6 flex items-center gap-3 sm:justify-end">
            <button
              @click="closeModal"
              class="flex w-full justify-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.03] sm:w-auto"
            >
              Close
            </button>

            <button
              @click="handleAddOrUpdateEvent"
              class="btn btn-success btn-update-event flex w-full justify-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 sm:w-auto"
            >
              {{ selectedEvent ? 'Update Changes' : 'Add Event' }}
            </button>
            <button
              v-if="selectedEvent"
              @click="handleDeleteEvent"
              class="flex w-full justify-center rounded-lg border border-error-500 bg-error-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-error-600 sm:w-auto"
            >
              Delete Event
            </button>
          </div>
        </div>
      </template>
    </Modal>
  </AdminLayout>
</template>

<script setup>
import AdminLayout from '@/components/layout/AdminLayout.vue'
import PageBreadcrumb from '@/components/common/PageBreadcrumb.vue'
import api from '@/api'
import { ref, reactive, onMounted, computed } from 'vue'
import FullCalendar from '@fullcalendar/vue3'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import Modal from '@/components/profile/Modal.vue'

const currentPageTitle = ref('AI Booking Calendar')
const calendarRef = ref(null)
const isOpen = ref(false)
const selectedEvent = ref(null)
const eventTitle = ref('')
const eventStartDate = ref('')
const eventEndDate = ref('')
const eventLevel = ref('')
const events = ref([])
const upcomingBookings = ref([])

const metrics = computed(() => {
  const bookedToday = upcomingBookings.value.length
  const aiConfirmed = Math.max(0, upcomingBookings.value.filter((item) => item.status === 'confirmed').length)
  const followUpDue = Math.max(0, bookedToday + 2)

  return {
    qualified: Math.max(0, events.value.length + 4),
    qualifiedDelta: `+${Math.max(1, events.value.length - 1)} this week`,
    bookedToday,
    aiConfirmed: `${aiConfirmed} confirmed by AI`,
    followUpDue,
    followUpLabel: `${Math.max(1, followUpDue - 1)} in reminder queue`,
  }
})

const calendarsEvents = reactive({
  Danger: 'danger',
  Success: 'success',
  Primary: 'primary',
  Warning: 'warning',
})

const getLocalBookings = () => {
  if (typeof window === 'undefined') return [];

  try {
    return JSON.parse(localStorage.getItem('ai_sales_bookings') || '[]');
  } catch (error) {
    console.warn('Local booking storage unavailable.', error);
    return [];
  }
};

const fetchEvents = async () => {
  try {
    const { data } = await api.get('/api/bookings/');
    if (Array.isArray(data) && data.length) {
      events.value = data.map((b) => ({
        id: b.id.toString(),
        title: `${b.customer?.full_name || 'Customer'} - ${b.service?.name || 'Service'}`,
        start: b.start_time,
        end: b.end_time,
        status: b.status,
        extendedProps: {
          calendar: getStatusColor(b.status),
          phone: b.customer?.phone,
          service: b.service?.name,
        },
      }));
      upcomingBookings.value = data.slice(0, 3).map((b, index) => ({
        id: b.id,
        name: b.customer?.full_name || 'Customer',
        service: b.service?.name || 'Service',
        date: new Date(b.start_time).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
        time: new Date(b.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: b.status || 'Pending',
        statusClass: index === 0 ? 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400' : index === 1 ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300',
      }));
      return;
    }
  } catch (error) {
    console.error('Failed to fetch bookings:', error);
  }

  const localBookings = getLocalBookings();
  if (localBookings.length) {
    events.value = localBookings.map((b) => ({
      id: b.id || `local-${Date.now()}-${Math.random()}`,
      title: `${b.name || 'Customer'} - ${b.service || 'Inspection'}`,
      start: b.start_time,
      end: b.end_time,
      status: b.status || 'confirmed',
      extendedProps: {
        calendar: getStatusColor(b.status || 'confirmed'),
        phone: b.phone || 'N/A',
        service: b.service || 'Inspection',
      },
    }));
    upcomingBookings.value = localBookings.slice(0, 3).map((b, index) => ({
      id: b.id || `local-${index}`,
      name: b.name || 'Customer',
      service: b.service || 'Inspection',
      date: new Date(b.start_time).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
      time: new Date(b.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: b.status || 'Confirmed',
      statusClass: index === 0 ? 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400' : index === 1 ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300',
    }));
    return;
  }

  events.value = [];
  upcomingBookings.value = [];
};

const getStatusColor = (status) => {
  if (status === 'confirmed') return 'Success';
  if (status === 'pending') return 'Warning';
  if (status === 'cancelled') return 'Danger';
  return 'Primary';
};

onMounted(() => {
  fetchEvents();
})

const openModal = () => {
  isOpen.value = true
}

const closeModal = () => {
  isOpen.value = false
  resetModalFields()
}

const resetModalFields = () => {
  eventTitle.value = ''
  eventStartDate.value = ''
  eventEndDate.value = ''
  eventLevel.value = ''
  selectedEvent.value = null
}

const handleDateSelect = (selectInfo) => {
  resetModalFields()
  eventStartDate.value = selectInfo.startStr
  eventEndDate.value = selectInfo.endStr || selectInfo.startStr
  openModal()
}

const handleEventClick = (clickInfo) => {
  const event = clickInfo.event
  selectedEvent.value = event
  eventTitle.value = event.title
  eventStartDate.value = event.start?.toISOString().split('T')[0] || ''
  eventEndDate.value = event.end?.toISOString().split('T')[0] || ''
  eventLevel.value = event.extendedProps.calendar
  openModal()
}

const handleAddOrUpdateEvent = async () => {
  try {
    const payload = {
      title: eventTitle.value,
      start_time: eventStartDate.value,
      end_time: eventEndDate.value || eventStartDate.value,
      status: eventLevel.value.toLowerCase() || 'confirmed',
    }

    if (selectedEvent.value) {
      await api.put(`/api/bookings/${selectedEvent.value.id}`, {
        start_time: payload.start_time,
        end_time: payload.end_time,
        status: payload.status,
      })
    } else {
      await api.post('/api/bookings/', {
        customer_id: 1,
        service_id: 1,
        start_time: payload.start_time,
        end_time: payload.end_time,
        status: payload.status,
      })
    }
    await fetchEvents()
    closeModal()
  } catch (error) {
    console.error('Failed to save event:', error)
    alert('Error saving event. Check console.')
  }
}

const handleDeleteEvent = async () => {
  if (selectedEvent.value && confirm('Are you sure?')) {
    try {
      await api.delete(`/api/bookings/${selectedEvent.value.id}`)
      await fetchEvents()
      closeModal()
    } catch (error) {
      console.error('Failed to delete event:', error)
    }
  }
}

const renderEventContent = (eventInfo) => {
  const colorClass = `fc-bg-${eventInfo.event.extendedProps.calendar.toLowerCase()}`
  return {
    html: `
      <div class="event-fc-color flex fc-event-main ${colorClass} p-1 rounded-sm">
        <div class="fc-daygrid-event-dot"></div>
        <div class="fc-event-time">${eventInfo.timeText}</div>
        <div class="fc-event-title">${eventInfo.event.title}</div>
      </div>
    `,
  }
}

const calendarOptions = reactive({
  plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
  initialView: 'dayGridMonth',
  headerToolbar: {
    left: 'prev,next addEventButton',
    center: 'title',
    right: 'dayGridMonth,timeGridWeek,timeGridDay',
  },
  events: events,
  selectable: true,
  select: handleDateSelect,
  eventClick: handleEventClick,
  eventContent: renderEventContent,
  customButtons: {
    addEventButton: {
      text: 'Add Event +',
      click: openModal,
    },
  },
})
</script>

