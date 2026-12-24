<template>
  <AdminLayout>
    <PageBreadcrumb pageTitle="CRM" />

    <div class="space-y-6">
      <div class="rounded-2xl border border-gray-200 bg-gradient-to-r from-brand-600 via-brand-500 to-indigo-600 p-6 text-white shadow-xl shadow-brand-500/20 dark:border-brand-800">
        <div class="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p class="text-[10px] font-black uppercase tracking-[0.2em] text-brand-100">HubSpot-style pipeline</p>
            <h2 class="mt-3 text-3xl font-black">Sales CRM</h2>
            <p class="mt-2 max-w-xl text-sm text-brand-50">Track every lead, deal, touchpoint, and conversion milestone in one place.</p>
          </div>

          <div class="flex flex-wrap gap-3">
            <button @click="isCreateModalOpen = true" class="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-[10px] font-black uppercase tracking-[0.12em] text-white transition hover:bg-white/15">New deal</button>
            <button class="rounded-xl bg-white px-4 py-2.5 text-[10px] font-black uppercase tracking-[0.12em] text-brand-600 transition hover:bg-brand-50">Add contact</button>
            <a :href="'/api/integrations/hubspot/oauth/start'" class="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-[10px] font-black uppercase tracking-[0.12em] text-white transition hover:bg-white/15">Connect HubSpot</a>
            <label class="rounded-xl bg-white/5 px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-white flex items-center gap-2">
              <input type="checkbox" v-model="useHubSpotData" @change="useHubSpotData ? fetchHubSpotDeals() : fetchDeals()" />
              Use HubSpot data
            </label>
          </div>
        </div>
      </div>

      <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div v-for="stat in stats" :key="stat.label" class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">{{ stat.label }}</p>
          <div class="mt-3 flex items-end justify-between gap-3">
            <h3 class="text-3xl font-black text-gray-900 dark:text-white">{{ stat.value }}</h3>
            <span :class="stat.trendClass" class="rounded-full px-2 py-1 text-[9px] font-black uppercase tracking-[0.12em]">{{ stat.trend }}</span>
          </div>
        </div>
      </div>

      <div class="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]">
        <div class="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div class="flex flex-1 flex-col gap-3 md:flex-row md:items-center">
            <div class="relative md:max-w-sm">
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Search deals, contacts, company..."
                class="h-11 w-full rounded-xl border border-gray-200 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:outline-none dark:border-gray-700 dark:text-white dark:placeholder:text-gray-500"
              />
            </div>
            <select v-model="stageFilter" class="h-11 rounded-xl border border-gray-200 bg-transparent px-3 text-sm text-gray-700 focus:border-brand-300 focus:outline-none dark:border-gray-700 dark:text-gray-200">
              <option value="All">All stages</option>
              <option v-for="option in dealStages" :key="option" :value="option">{{ option }}</option>
            </select>
            <label class="ml-3 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <input type="checkbox" v-model="showSampleData" />
              <span class="text-[11px] font-black uppercase tracking-[0.08em]">Show sample data</span>
            </label>
          </div>

          <div class="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400">
            <span>{{ filteredDeals.length }} results</span>
          </div>
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <div class="mb-5 flex items-center justify-between">
            <div>
              <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">Pipeline</p>
              <h3 class="mt-2 text-xl font-black text-gray-900 dark:text-white">Sales pipeline</h3>
            </div>
            <button class="text-[10px] font-black uppercase tracking-[0.12em] text-brand-500 hover:underline">Export</button>
          </div>

          <div class="grid gap-4 xl:grid-cols-5">
            <div v-for="column in filteredColumns" :key="column.id" class="rounded-2xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900/30">
              <div class="mb-3 flex items-center justify-between">
                <p class="text-[10px] font-black uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">{{ column.title }}</p>
                <span class="rounded-full bg-white px-2 py-1 text-[9px] font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">{{ column.items.length }}</span>
              </div>

              <div class="space-y-3">
                <div
                  v-for="deal in column.items"
                  :key="deal.id"
                  @click="openDeal(deal)"
                  class="cursor-pointer rounded-xl border border-gray-200 bg-white p-3 shadow-sm transition hover:border-brand-200 hover:shadow-md dark:border-gray-700 dark:bg-gray-950/40"
                >
                  <div class="flex items-start justify-between gap-2">
                    <div>
                      <p class="text-sm font-bold text-gray-900 dark:text-white">{{ deal.company }}</p>
                      <p class="mt-1 text-[11px] text-gray-500 dark:text-gray-400">{{ deal.contact }}</p>
                    </div>
                    <div class="flex items-center gap-2">
                      <span class="rounded-full bg-brand-50 px-2 py-1 text-[9px] font-bold uppercase text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">{{ deal.priority }}</span>
                      <span :class="deal.qualification && deal.qualification.status === 'qualified' ? 'rounded-full bg-emerald-100 px-2 py-1 text-[9px] font-bold uppercase text-emerald-700' : deal.qualification && deal.qualification.status === 'needs_more_info' ? 'rounded-full bg-amber-100 px-2 py-1 text-[9px] font-bold uppercase text-amber-700' : 'rounded-full bg-gray-100 px-2 py-1 text-[9px] font-bold uppercase text-gray-700'">{{ deal.qualification?.status ? deal.qualification.status : 'unknown' }}</span>
                    </div>
                  </div>

                  <div class="mt-3 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                    <span>Value</span>
                    <span class="font-bold text-gray-800 dark:text-white">{{ deal.value }}</span>
                  </div>

                  <div class="mt-2 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                    <span>Due</span>
                    <span>{{ deal.due }}</span>
                  </div>
                                  <div class="mt-3 flex items-center justify-between">
                                    <div class="flex items-center gap-2">
                                      <button @click.stop.prevent="pushToHubSpot(deal)" class="rounded-lg border border-gray-200 px-3 py-1 text-[11px] font-bold hover:bg-gray-100 dark:border-gray-700">Push to HubSpot</button>
                                      <span class="text-[11px] text-gray-500">Status: <strong class="ml-1">{{ deal.hubspot_status || 'not_synced' }}</strong></span>
                                    </div>
                                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-6">
          <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">Funnel</p>
            <h3 class="mt-2 text-lg font-black text-gray-900 dark:text-white">Conversion overview</h3>

            <div class="mt-5 space-y-3">
              <div v-for="funnel in funnelData" :key="funnel.label" class="space-y-1">
                <div class="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                  <span>{{ funnel.label }}</span>
                  <span class="font-bold text-gray-800 dark:text-white">{{ funnel.value }}</span>
                </div>
                <div class="h-2 rounded-full bg-gray-200 dark:bg-gray-800">
                  <div class="h-2 rounded-full bg-gradient-to-r from-brand-500 to-indigo-500" :style="{ width: funnel.percent + '%' }"></div>
                </div>
              </div>
            </div>
          </div>

          <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">Tasks</p>
            <h3 class="mt-2 text-lg font-black text-gray-900 dark:text-white">Today</h3>

            <div class="mt-4 space-y-3">
              <div v-for="task in tasks" :key="task.id" class="rounded-xl bg-gray-50 p-3 dark:bg-gray-900/40">
                <div class="flex items-center justify-between gap-3">
                  <p class="text-sm font-semibold text-gray-800 dark:text-white">{{ task.title }}</p>
                  <span :class="task.className" class="rounded-full px-2 py-1 text-[9px] font-black uppercase tracking-[0.12em]">{{ task.status }}</span>
                </div>
                <p class="mt-2 text-[11px] text-gray-500 dark:text-gray-400">{{ task.owner }} • {{ task.time }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <div class="mb-5 flex items-center justify-between">
            <div>
              <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">Contacts</p>
              <h3 class="mt-2 text-xl font-black text-gray-900 dark:text-white">Recent contacts</h3>
            </div>
            <button class="text-[10px] font-black uppercase tracking-[0.12em] text-brand-500 hover:underline">View all</button>
          </div>

          <div class="overflow-x-auto">
            <table class="min-w-full">
              <thead>
                <tr class="border-b border-gray-200 dark:border-gray-700">
                  <th class="pb-3 text-left text-[10px] font-bold uppercase tracking-[0.14em] text-gray-400">Contact</th>
                  <th class="pb-3 text-left text-[10px] font-bold uppercase tracking-[0.14em] text-gray-400">Company</th>
                  <th class="pb-3 text-left text-[10px] font-bold uppercase tracking-[0.14em] text-gray-400">Stage</th>
                  <th class="pb-3 text-left text-[10px] font-bold uppercase tracking-[0.14em] text-gray-400">Last touch</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-200 dark:divide-gray-700">
                <tr v-for="contact in contacts" :key="contact.id">
                  <td class="py-3 pr-3">
                    <div>
                      <p class="text-sm font-bold text-gray-800 dark:text-white">{{ contact.name }}</p>
                      <p class="text-[11px] text-gray-500 dark:text-gray-400">{{ contact.email }}</p>
                    </div>
                  </td>
                  <td class="py-3 pr-3 text-sm text-gray-700 dark:text-gray-300">{{ contact.company }}</td>
                  <td class="py-3 pr-3">
                    <span :class="contact.stageClass" class="rounded-full px-2 py-1 text-[9px] font-black uppercase tracking-[0.12em]">{{ contact.stage }}</span>
                  </td>
                  <td class="py-3 text-sm text-gray-500 dark:text-gray-400">{{ contact.lastTouch }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">Activity</p>
          <h3 class="mt-2 text-xl font-black text-gray-900 dark:text-white">Recent activity</h3>

          <div class="mt-5 space-y-4">
            <div v-for="activity in activities" :key="activity.id" class="flex gap-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-900/40">
              <div :class="activity.dotClass" class="mt-1 h-2.5 w-2.5 rounded-full"></div>
              <div>
                <p class="text-sm font-semibold text-gray-800 dark:text-white">{{ activity.title }}</p>
                <p class="mt-1 text-[11px] text-gray-500 dark:text-gray-400">{{ activity.detail }}</p>
              </div>
            </div>
          </div>
        </div>
        
        <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-gray-400">Conversations</p>
          <h3 class="mt-2 text-xl font-black text-gray-900 dark:text-white">Recent chats</h3>

                <div class="mt-5 space-y-3">
                  <div v-for="session in sessions" :key="session.session_id" class="flex items-start justify-between gap-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-900/40">
                    <div class="flex-1">
                      <p class="text-sm font-semibold text-gray-800 dark:text-white">{{ session.last?.content && session.last?.content.length > 80 ? session.last.content.slice(0,80) + '…' : session.last?.content || '—' }}</p>
                      <p class="mt-1 text-[11px] text-gray-500 dark:text-gray-400">{{ new Date(session.last?.captured_at).toLocaleString() }} • {{ session.count }} messages</p>
                    </div>
                    <div class="flex items-center gap-2">
                      <button @click="openSession(session.session_id)" class="rounded-lg border border-gray-200 px-3 py-1 text-[11px] font-bold hover:bg-gray-100 dark:border-gray-700">Open</button>
                    </div>
                  </div>
                  <div v-if="!sessions.length" class="text-sm text-gray-500">No recent conversations yet.</div>
                </div>
        </div>
      </div>
    </div>

    <div v-if="isCreateModalOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-4">
      <div class="w-full max-w-xl rounded-3xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900">
        <div class="mb-5 flex items-center justify-between">
          <div>
            <p class="text-[10px] font-black uppercase tracking-[0.18em] text-brand-500">New deal</p>
            <h3 class="mt-2 text-2xl font-black text-gray-900 dark:text-white">Create a new deal</h3>
          </div>
          <button @click="isCreateModalOpen = false" class="rounded-full border border-gray-200 p-2 text-gray-500 dark:border-gray-700 dark:text-gray-300">✕</button>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label class="mb-1 block text-xs font-bold uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400">Company</label>
            <input v-model="newDeal.company" type="text" class="h-11 w-full rounded-xl border border-gray-200 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:outline-none dark:border-gray-700 dark:text-white" placeholder="Acme GmbH" />
          </div>

          <div>
            <label class="mb-1 block text-xs font-bold uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400">Contact</label>
            <input v-model="newDeal.contact" type="text" class="h-11 w-full rounded-xl border border-gray-200 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:outline-none dark:border-gray-700 dark:text-white" placeholder="Marta Smith" />
          </div>

          <div>
            <label class="mb-1 block text-xs font-bold uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400">Owner</label>
            <input v-model="newDeal.owner" type="text" class="h-11 w-full rounded-xl border border-gray-200 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:outline-none dark:border-gray-700 dark:text-white" placeholder="AI Sales Ops" />
          </div>

          <div>
            <label class="mb-1 block text-xs font-bold uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400">Email</label>
            <input v-model="newDeal.email" type="email" class="h-11 w-full rounded-xl border border-gray-200 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:outline-none dark:border-gray-700 dark:text-white" placeholder="marta@acme.com" />
          </div>

          <div>
            <label class="mb-1 block text-xs font-bold uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400">Phone</label>
            <input v-model="newDeal.phone" type="text" class="h-11 w-full rounded-xl border border-gray-200 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:outline-none dark:border-gray-700 dark:text-white" placeholder="+49 30 123 456" />
          </div>

          <div>
            <label class="mb-1 block text-xs font-bold uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400">Stage</label>
            <select v-model="newDeal.stage" class="h-11 w-full rounded-xl border border-gray-200 bg-transparent px-3 text-sm text-gray-700 focus:border-brand-300 focus:outline-none dark:border-gray-700 dark:text-gray-200">
              <option v-for="option in dealStages" :key="option" :value="option">{{ option }}</option>
            </select>
          </div>

          <div>
            <label class="mb-1 block text-xs font-bold uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400">Value</label>
            <input v-model="newDeal.value" type="text" class="h-11 w-full rounded-xl border border-gray-200 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:outline-none dark:border-gray-700 dark:text-white" placeholder="€15.4K" />
          </div>

          <div class="sm:col-span-2">
            <label class="mb-1 block text-xs font-bold uppercase tracking-[0.12em] text-gray-500 dark:text-gray-400">Next step</label>
            <input v-model="newDeal.nextStep" type="text" class="h-11 w-full rounded-xl border border-gray-200 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:outline-none dark:border-gray-700 dark:text-white" placeholder="Send pricing and meeting link" />
          </div>
        </div>

        <div class="mt-6 flex items-center justify-end gap-3">
          <button @click="isCreateModalOpen = false" class="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-[10px] font-black uppercase tracking-[0.12em] text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">Cancel</button>
          <button @click="createDeal" class="rounded-xl bg-brand-600 px-4 py-2.5 text-[10px] font-black uppercase tracking-[0.12em] text-white">Create deal</button>
        </div>
      </div>
    </div>

    <aside v-if="selectedDeal" class="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl border-l border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-950">
      <div class="flex w-full flex-col">
        <div class="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-700">
          <div>
            <p class="text-[10px] font-black uppercase tracking-[0.18em] text-brand-500">Deal detail</p>
            <h3 class="mt-1 text-xl font-black text-gray-900 dark:text-white">{{ selectedDeal.company }}</h3>
          </div>
          <button @click="closeDeal" class="rounded-full border border-gray-200 p-2 text-gray-500 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">✕</button>
        </div>

        <div class="flex-1 space-y-5 overflow-y-auto p-5">
          <div class="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/40">
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">Owner</p>
                <p class="mt-2 text-sm font-bold text-gray-800 dark:text-white">{{ selectedDeal.owner }}</p>
              </div>
              <span class="rounded-full bg-brand-100 px-2 py-1 text-[9px] font-black uppercase tracking-[0.12em] text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">{{ selectedDeal.priority }}</span>
            </div>

            <div class="mt-4 grid gap-3 sm:grid-cols-2">
              <div class="rounded-xl bg-white p-3 dark:bg-gray-950/80">
                <p class="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">Value</p>
                <p class="mt-2 text-lg font-black text-gray-900 dark:text-white">{{ selectedDeal.value }}</p>
              </div>
              <div class="rounded-xl bg-white p-3 dark:bg-gray-950/80">
                <p class="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">Next step</p>
                <p class="mt-2 text-sm font-semibold text-gray-700 dark:text-gray-200">{{ selectedDeal.nextStep }}</p>
              </div>
            </div>
          </div>

          <div class="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900/40">
            <div class="mb-3 flex items-center justify-between">
              <p class="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">Lead info</p>
              <button @click="openEdit" class="text-[10px] font-black uppercase tracking-[0.12em] text-brand-500 hover:underline">Edit</button>
            </div>

            <div class="space-y-3 text-sm text-gray-700 dark:text-gray-300">
              <div class="flex justify-between gap-3"><span class="text-gray-500 dark:text-gray-400">Contact</span><span class="font-semibold text-gray-900 dark:text-white">{{ selectedDeal.contact }}</span></div>
              <div class="flex justify-between gap-3"><span class="text-gray-500 dark:text-gray-400">Email</span><span class="font-semibold text-gray-900 dark:text-white">{{ selectedDeal.email }}</span></div>
              <div class="flex justify-between gap-3"><span class="text-gray-500 dark:text-gray-400">Phone</span><span class="font-semibold text-gray-900 dark:text-white">{{ selectedDeal.phone }}</span></div>
              <div v-if="selectedDeal.vehicle" class="flex justify-between gap-3"><span class="text-gray-500 dark:text-gray-400">Vehicle</span><span class="font-semibold text-gray-900 dark:text-white">{{ selectedDeal.vehicle.brand }} {{ selectedDeal.vehicle.model }} {{ selectedDeal.vehicle.year }}</span></div>
              <div class="flex justify-between gap-3"><span class="text-gray-500 dark:text-gray-400">Stage</span>
                <select v-model="selectedDeal.stage" @change="updateDealStage(selectedDeal.stage)" class="rounded-lg border border-gray-200 bg-transparent px-2 py-1 text-xs font-bold uppercase tracking-[0.12em] text-gray-700 dark:border-gray-700 dark:text-gray-200">
                  <option v-for="option in dealStages" :key="option" :value="option">{{ option }}</option>
                </select>
              </div>
            </div>
          </div>

          <div v-if="isEditMode" class="fixed inset-0 z-60 flex items-center justify-center bg-black/40 p-4">
            <div class="w-full max-w-2xl rounded-lg bg-white p-6 dark:bg-gray-900">
              <h4 class="text-lg font-black">Edit deal</h4>
              <div class="mt-4 grid gap-3 sm:grid-cols-2">
                <input v-model="editForm.company" placeholder="Company" class="p-2 border" />
                <input v-model="editForm.contact" placeholder="Contact" class="p-2 border" />
                <input v-model="editForm.email" placeholder="Email" class="p-2 border" />
                <input v-model="editForm.phone" placeholder="Phone" class="p-2 border" />
                <input v-model="editForm.value" placeholder="Value (e.g. €27.0K or 27000)" class="p-2 border col-span-2" />
                <select v-model="editForm.stage" class="p-2 border col-span-2">
                  <option v-for="opt in dealStages" :key="opt" :value="opt">{{ opt }}</option>
                </select>
              </div>
              <div class="mt-4 flex justify-end gap-2">
                <button @click="cancelEdit" class="px-4 py-2 border">Cancel</button>
                <button @click="saveEdit" class="px-4 py-2 bg-brand-600 text-white">Save</button>
              </div>
            </div>
          </div>

          <div class="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900/40">
            <p class="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">Notes</p>
            <div class="mt-3 space-y-3">
              <div v-for="note in selectedDeal.notes" :key="note.id" class="rounded-xl bg-gray-50 p-3 dark:bg-gray-950/60">
                <p class="text-xs text-gray-500 dark:text-gray-400">{{ note.author }} • {{ note.time }}</p>
                <p class="mt-2 text-sm text-gray-700 dark:text-gray-200">{{ note.text }}</p>
              </div>
            </div>

            <div class="mt-4 flex gap-2">
              <input v-model="newNote" type="text" placeholder="Add a note..." class="h-11 flex-1 rounded-xl border border-gray-200 bg-transparent px-3 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:outline-none dark:border-gray-700 dark:text-white dark:placeholder:text-gray-500" />
              <button @click="addNote" class="rounded-xl bg-brand-600 px-4 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-white">Add</button>
            </div>
          </div>

          <div class="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900/40">
            <p class="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">Activity</p>
            <div class="mt-4 space-y-4">
              <div v-for="item in selectedDeal.timeline" :key="item.id" class="flex gap-3">
                <div :class="item.dot" class="mt-1 h-2.5 w-2.5 rounded-full"></div>
                <div class="flex-1">
                  <p class="text-sm font-semibold text-gray-800 dark:text-white">{{ item.title }}</p>
                  <p class="mt-1 text-[11px] text-gray-500 dark:text-gray-400">{{ item.detail }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>

    <aside v-if="selectedSession" class="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl border-l border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-950">
      <div class="flex w-full flex-col">
        <div class="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-700">
          <div>
            <p class="text-[10px] font-black uppercase tracking-[0.18em] text-brand-500">Conversation</p>
            <h3 class="mt-1 text-xl font-black text-gray-900 dark:text-white">Conversation</h3>
          </div>
          <button @click="closeSession" class="rounded-full border border-gray-200 p-2 text-gray-500 transition hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">✕</button>
        </div>

        <div class="flex-1 space-y-5 overflow-y-auto p-5">
          <div class="space-y-3">
            <p class="text-sm text-gray-700 dark:text-gray-200">Session: {{ selectedSession }}</p>
            <div class="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/40">
              <div class="space-y-4">
                <div v-for="msg in sessionMessages" :key="msg.id" class="">
                  <div :class="msg.role === 'user' ? 'text-left' : 'text-right'">
                    <p class="text-xs text-gray-500">{{ msg.role }} • {{ new Date(msg.captured_at).toLocaleString() }}</p>
                    <p class="mt-1 text-sm text-gray-800 dark:text-white">{{ msg.content }}</p>
                  </div>
                </div>
              </div>

              <div class="mt-4 flex items-center gap-3">
                <button :disabled="!useHubSpotData || pushingChat" @click="pushChatToHubSpot(selectedChat || { id: selectedSession, user_text: sessionMessages[0]?.content, booking_prefill: {}, qualification: sessionMessages[0]?.qualification })" class="rounded-xl bg-brand-600 px-4 py-2 text-[12px] font-black uppercase tracking-[0.08em] text-white disabled:opacity-50">Push to HubSpot</button>
                <span class="text-sm text-gray-600 dark:text-gray-300">Status: <strong class="ml-1">{{ selectedChat?.hubspot_status || 'not_synced' }}</strong></span>
              </div>

              <div class="mt-4">
                <textarea v-model="adminReply" rows="3" placeholder="Write a reply or internal note..." class="w-full rounded-md border p-3 dark:bg-gray-800"></textarea>
                <div class="mt-2 flex justify-end">
                  <button @click="sendAdminReply" class="rounded-md bg-brand-600 px-4 py-2 text-white">Send reply</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  </AdminLayout>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import AdminLayout from '@/components/layout/AdminLayout.vue'
import PageBreadcrumb from '@/components/common/PageBreadcrumb.vue'

const dealStages = ['New leads', 'Qualified', 'Proposal', 'Negotiation', 'Won']
const stageFilter = ref('All')
const searchQuery = ref('')
const useHubSpotData = ref(false)
const selectedDeal = ref(null)
const newNote = ref('')
const adminReply = ref('')
const isCreateModalOpen = ref(false)

const newDeal = ref({
  company: '',
  contact: '',
  email: '',
  phone: '',
  owner: 'AI Sales Ops',
  stage: 'New leads',
  value: '€10.0K',
  nextStep: 'Send pricing and meeting link',
})

const baseDeals = ref([
  {
    id: 1,
    company: 'NorthStar Labs',
    isSample: true,
    contact: 'Lena Petrov',
    email: 'lena@northstarlabs.io',
    phone: '+49 30 123 456',
    owner: 'Olena',
    stage: 'New leads',
    priority: 'Hot',
    value: '€12.3K',
    due: 'Today',
    nextStep: 'Send intro deck and calendar link',
    notes: [{ id: 1, author: 'Olena', time: '2h ago', text: 'Lead came from website inquiry and asked for a same-week demo.' }],
    timeline: [
      { id: 1, title: 'Lead captured', detail: 'Website form submitted and tagged as new lead.', dot: 'bg-brand-500' },
      { id: 2, title: 'AI qualification', detail: 'Budget, timeline, and buying intent were auto-recorded.', dot: 'bg-emerald-500' },
    ],
  },
  {
    id: 2,
    company: 'BluePeak',
    isSample: true,
    contact: 'Jens Miller',
    email: 'jens@bluepeak.com',
    phone: '+49 171 222 3344',
    owner: 'Mark',
    stage: 'New leads',
    priority: 'Warm',
    value: '€8.7K',
    due: 'Tomorrow',
    nextStep: 'Follow up with a case study',
    notes: [{ id: 1, author: 'Mark', time: '1d ago', text: 'Interested in a fast onboarding option.' }],
    timeline: [
      { id: 1, title: 'Initial contact', detail: 'Follow-up email sent after the website conversation.', dot: 'bg-brand-500' },
    ],
  },
  {
    id: 3,
    company: 'LumaFlow',
    isSample: true,
    contact: 'Sophie Tran',
    email: 'sophie@lumaflow.ai',
    phone: '+49 151 773 8841',
    owner: 'Ava',
    stage: 'Qualified',
    priority: 'Hot',
    value: '€24.1K',
    due: 'Thu',
    nextStep: 'Prepare and send the proposal packet',
    notes: [{ id: 1, author: 'Ava', time: 'Today', text: 'Qualified after pricing fit and urgency check.' }],
    timeline: [{ id: 1, title: 'Qualified', detail: 'Budget and decision timeline were confirmed.', dot: 'bg-emerald-500' }],
  },
  {
    id: 4,
    company: 'Aether Works',
    isSample: true,
    contact: 'Alex Noor',
    email: 'alex@aetherworks.io',
    phone: '+41 44 555 1122',
    owner: 'Nina',
    stage: 'Qualified',
    priority: 'Warm',
    value: '€16.3K',
    due: 'Fri',
    nextStep: 'Book a discovery call with operations lead',
    notes: [{ id: 1, author: 'Nina', time: 'Today', text: 'Asks for a tailored onboarding breakdown.' }],
    timeline: [{ id: 1, title: 'Discovery call booked', detail: 'Call confirmed for Friday morning.', dot: 'bg-brand-500' }],
  },
  {
    id: 5,
    company: 'Crestline',
    isSample: true,
    contact: 'Daniel Fischer',
    email: 'daniel@crestline.de',
    phone: '+49 40 987 654',
    owner: 'Olena',
    stage: 'Proposal',
    priority: 'Hot',
    value: '€31.9K',
    due: 'Mon',
    nextStep: 'Finalize package details and legal terms',
    notes: [{ id: 1, author: 'Olena', time: 'Yesterday', text: 'Client liked the ROI calculator and asks for a formal quote.' }],
    timeline: [{ id: 1, title: 'Proposal created', detail: 'Scope and pricing were aligned with the client need.', dot: 'bg-amber-500' }],
  },
  {
    id: 6,
    company: 'Harbor One',
    isSample: true,
    contact: 'Mia Clarke',
    email: 'mia@harborone.com',
    phone: '+1 415 322 1200',
    owner: 'Mark',
    stage: 'Negotiation',
    priority: 'High',
    value: '€42.8K',
    due: 'Tue',
    nextStep: 'Finalize procurement and legal approval',
    notes: [{ id: 1, author: 'Mark', time: '2d ago', text: 'Negotiation is positive; legal review is the last blocker.' }],
    timeline: [{ id: 1, title: 'Legal review', detail: 'Procurement is checking payment terms and SLA.', dot: 'bg-amber-500' }],
  },
  {
    id: 7,
    company: 'Summit View',
    isSample: true,
    contact: 'Nico Hayes',
    email: 'nico@summitview.com',
    phone: '+49 160 311 8810',
    owner: 'Ava',
    stage: 'Negotiation',
    priority: 'Warm',
    value: '€19.6K',
    due: 'Wed',
    nextStep: 'Run a final pricing review and close commitment',
    notes: [{ id: 1, author: 'Ava', time: '1d ago', text: 'Working through contract revisions with the finance team.' }],
    timeline: [{ id: 1, title: 'Negotiation', detail: 'Final pricing and terms are under review.', dot: 'bg-amber-500' }],
  },
  {
    id: 8,
    company: 'BridgeCore',
    isSample: true,
    contact: 'Emma Lee',
    email: 'emma@bridgecore.com',
    phone: '+44 20 5555 7788',
    owner: 'Nina',
    stage: 'Won',
    priority: 'Won',
    value: '€27.0K',
    due: 'Closed',
    nextStep: 'Kick off onboarding and migration plan',
    notes: [{ id: 1, author: 'Nina', time: '3d ago', text: 'Deal closed after a successful final decision meeting.' }],
    timeline: [{ id: 1, title: 'Deal won', detail: 'The onboarding and migration plan is scheduled.', dot: 'bg-indigo-500' }],
  },
])

const stats = computed(() => {
  if (statsData.value) {
    const s = statsData.value
    return [
      { label: 'Pipeline value', value: s.pipeline_value_display || '€0', trend: '+0%', trendClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' },
      { label: 'Won this month', value: String(s.won_this_month || 0), trend: '+0', trendClass: 'bg-brand-100 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300' },
      { label: 'Open deals', value: String(s.open_deals || 0), trend: '+0', trendClass: 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' },
      { label: 'Conversion rate', value: `${s.conversion_rate || 0}%`, trend: '+0.0%', trendClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300' },
    ]
  }
  const valueNumbers = baseDeals.value
    .filter((deal) => deal.stage !== 'Won')
    .map((deal) => Number(String(deal.value).replace(/[^\d.]/g, '')))

  const pipelineTotal = valueNumbers.reduce((sum, current) => sum + current, 0)
  const wonDeals = baseDeals.value.filter((deal) => deal.stage === 'Won').length
  const openDeals = baseDeals.value.length - wonDeals
  const conversion = Math.round((wonDeals / baseDeals.value.length) * 100)

  return [
    { label: 'Pipeline value', value: `€${pipelineTotal.toFixed(1)}K`, trend: '+18.4%', trendClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' },
    { label: 'Won this month', value: String(wonDeals), trend: '+8', trendClass: 'bg-brand-100 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300' },
    { label: 'Open deals', value: String(openDeals), trend: '+12', trendClass: 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' },
    { label: 'Conversion rate', value: `${conversion}%`, trend: '+5.2%', trendClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300' },
  ]
})

const statsData = ref(null)

const fetchStats = async () => {
  try {
    const res = await fetch('/api/admin/crm/stats')
    if (!res.ok) return
    const json = await res.json()
    statsData.value = json
  } catch (e) { console.error('fetchStats', e) }
}

const pipelineColumns = [
  { id: 'new', title: 'New leads' },
  { id: 'qualified', title: 'Qualified' },
  { id: 'proposal', title: 'Proposal' },
  { id: 'negotiation', title: 'Negotiation' },
  { id: 'won', title: 'Won' },
]

const showSampleData = ref(false)

const matchesSearch = (deal) => {
  if (!searchQuery.value.trim()) return true
  const query = searchQuery.value.toLowerCase()
  return [deal.company, deal.contact, deal.email, deal.owner].some((field) => String(field || '').toLowerCase().includes(query))
}

const filteredDeals = computed(() => {
  return baseDeals.value.filter((deal) => {
    if (!showSampleData.value && deal.isSample) return false
    const matchesStage = stageFilter.value === 'All' || deal.stage === stageFilter.value
    return matchesStage && matchesSearch(deal)
  })
})

const filteredColumns = computed(() => {
  return pipelineColumns.map((column) => ({
    ...column,
    items: filteredDeals.value.filter((deal) => deal.stage === column.title),
  }))
})

const funnelData = computed(() => {
  const totals = dealStages.map((stage) => ({
    label: stage,
    value: baseDeals.value.filter((deal) => deal.stage === stage).length,
  }))

  const max = Math.max(...totals.map((item) => item.value), 1)
  return totals.map((item) => ({
    label: item.label,
    value: String(item.value),
    percent: Math.round((item.value / max) * 100),
  }))
})

const tasks = [
  { id: 1, title: 'Send proposal for NorthStar Labs', owner: 'Olena', time: '09:30', status: 'urgent', className: 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-300' },
  { id: 2, title: 'Follow-up call with BluePeak', owner: 'Mark', time: '11:00', status: 'pending', className: 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' },
  { id: 3, title: 'Finalize quote for Crestline', owner: 'Ava', time: '15:00', status: 'scheduled', className: 'bg-brand-100 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300' },
]

const contacts = computed(() => {
  const visible = baseDeals.value.filter(d => showSampleData.value || !d.isSample)
  return visible.slice(0, 4).map((deal) => ({
    id: deal.id,
    name: deal.contact,
    email: deal.email,
    company: deal.company,
    stage: deal.stage,
    lastTouch: deal.due,
    stageClass: deal.stage === 'Won'
      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300'
      : deal.stage === 'Proposal' || deal.stage === 'Negotiation'
        ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300'
        : 'bg-brand-100 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300',
  }))
})

const activities = [
  { id: 1, title: 'Proposal sent to LumaFlow', detail: 'Sales team shared the updated package and pricing deck.', dotClass: 'bg-brand-500' },
  { id: 2, title: 'NorthStar Labs requested a call', detail: 'Scheduling set for this afternoon with the product lead.', dotClass: 'bg-emerald-500' },
  { id: 3, title: 'Harbor One entered negotiation', detail: 'Legal and procurement review is in progress.', dotClass: 'bg-amber-500' },
  { id: 4, title: 'BridgeCore was marked won', detail: 'Payment terms and onboarding timeline were finalized.', dotClass: 'bg-indigo-500' },
]

const chats = ref([])
const sessions = ref([])
const sessionMessages = ref([])
const selectedSession = ref(null)
const selectedChat = ref(null)
const pushingChat = ref(false)

const openChat = (chat) => {
  selectedChat.value = chat
}

const closeChat = () => {
  selectedChat.value = null
}

const fetchChatLogs = async () => {
  try {
    const res = await fetch('/api/admin/crm/chat-logs')
    if (!res.ok) return
    const data = await res.json()
    chats.value = data.chats || []
  } catch (e) { console.error('Failed to fetch chat logs', e) }
}

const fetchSessions = async () => {
  try {
    const res = await fetch('/api/admin/crm/chats')
    if (!res.ok) return
    const data = await res.json()
    sessions.value = data.sessions || []
  } catch (e) { console.error('fetchSessions', e) }
}

const openSession = async (sessionId) => {
  try {
    selectedSession.value = sessionId
    const res = await fetch(`/api/admin/crm/chats/${sessionId}/history`)
    if (!res.ok) return
    const json = await res.json()
    sessionMessages.value = json.messages || []
    selectedChat.value = { id: sessionId, user_text: sessionMessages.value[0]?.content || '', captured_at: sessionMessages.value[0]?.captured_at }
  } catch (e) { console.error('openSession', e) }
}

const pushChatToHubSpot = async (chat) => {
  if (!chat) return
  if (!useHubSpotData.value) {
    alert('HubSpot not connected. Connect HubSpot first.')
    return
  }
  try {
    pushingChat.value = true
    // construct a lead object compatible with push-lead endpoint
    const lead = {
      id: chat.id,
      company: chat.booking_prefill?.service || chat.qualification?.service || 'Website lead',
      contact: chat.qualification?.contact?.name || chat.booking_prefill?.name || chat.user_text?.slice(0,30) || '',
      email: chat.qualification?.contact?.email || chat.booking_prefill?.email || '',
      phone: chat.qualification?.contact?.phone || chat.booking_prefill?.phone || chat.phone || '',
      booking_prefill: chat.booking_prefill || {},
      user_text: chat.user_text || (sessionMessages.value && sessionMessages.value[0]?.content) || '',
    }

    const res = await fetch('/api/integrations/hubspot/push-lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lead }) })
    const data = await res.json()
    if (res.ok && data.ok) {
      selectedChat.value.hubspot_status = 'synced'
      selectedChat.value.hubspot_ids = data
      try { await fetch('/api/admin/crm/local-deals', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({}, lead, { hubspot_ids: data })) }) } catch (e) { /* ignore */ }
    } else {
      selectedChat.value.hubspot_status = 'error'
      selectedChat.value.hubspot_error = data.error || 'push failed'
    }
  } catch (e) {
    selectedChat.value.hubspot_status = 'error'
    selectedChat.value.hubspot_error = String(e)
  } finally { pushingChat.value = false }
}

const openDeal = (deal) => {
  selectedDeal.value = deal
}

const closeDeal = () => {
  selectedDeal.value = null
}

const addNote = () => {
  if (!selectedDeal.value || !newNote.value.trim()) return

  selectedDeal.value.notes.unshift({
    id: Date.now(),
    author: 'You',
    time: 'Just now',
    text: newNote.value.trim(),
  })

  selectedDeal.value.timeline.unshift({
    id: Date.now() + 1,
    title: 'Note added',
    detail: newNote.value.trim(),
    dot: 'bg-brand-500',
  })

  newNote.value = ''
}

const sendAdminReply = async () => {
  if (!selectedSession.value || !adminReply.value.trim()) return
  try {
    const payload = { role: 'assistant', content: adminReply.value.trim() }
    const res = await fetch(`/api/admin/crm/chats/${selectedSession.value}/history`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
    if (!res.ok) throw new Error('failed')
    const json = await res.json()
    sessionMessages.value.push(json.record)
    adminReply.value = ''
  } catch (e) { console.error('sendAdminReply', e) }
}

const updateDealStage = (stage) => {
  if (!selectedDeal.value) return

  const current = selectedDeal.value
  current.stage = stage
  current.timeline.unshift({
    id: Date.now(),
    title: `Moved to ${stage}`,
    detail: 'Deal stage updated by sales team.',
    dot: 'bg-emerald-500',
  })
}

const createDeal = () => {
  const filled = newDeal.value
  const required = [filled.company, filled.contact, filled.email]
  if (required.some((value) => !value || !String(value).trim())) return

  const created = {
    id: Date.now(),
    company: filled.company.trim(),
    contact: filled.contact.trim(),
    email: filled.email.trim(),
    phone: filled.phone?.trim() || 'No phone',
    owner: filled.owner?.trim() || 'AI Sales Ops',
    stage: filled.stage,
    priority: 'Warm',
    value: filled.value?.trim() || '€10.0K',
    due: 'New',
    nextStep: filled.nextStep?.trim() || 'Send pricing and meeting link',
    notes: [{ id: Date.now(), author: 'AI Sales Ops', time: 'Just now', text: 'New deal created from the CRM form.' }],
    timeline: [
      { id: Date.now() + 1, title: 'Deal created', detail: 'A new opportunity was created in the pipeline.', dot: 'bg-brand-500' },
    ],
  }


  created.hubspot_status = 'not_synced'

  ;(async () => {
    try {
      const res = await fetch('/api/admin/crm/local-deals', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(created) })
      const data = await res.json()
      if (data.ok && data.record) {
        created.id = data.record.id
        created.created_at = data.record.created_at
      }
    } catch (e) { console.error('Failed to persist deal', e) }
  })()

  baseDeals.value = [created, ...baseDeals.value]
  selectedDeal.value = created
  isCreateModalOpen.value = false
  newDeal.value = {
    company: '',
    contact: '',
    email: '',
    phone: '',
    owner: 'AI Sales Ops',
    stage: 'New leads',
    value: '€10.0K',
    nextStep: 'Send pricing and meeting link',
  }
  // refresh aggregate stats
  try { fetchStats() } catch (e) { /* ignore */ }
}

const closeSession = () => {
  selectedSession.value = null
  selectedChat.value = null
  sessionMessages.value = []
}

const pushToHubSpot = async (deal) => {
  if (!deal) return
  try {
    deal.hubspot_status = 'syncing'
    const res = await fetch('/api/integrations/hubspot/push-lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lead: deal }) })
    const data = await res.json()
    if (res.ok && data.ok) {
      deal.hubspot_status = 'synced'
      deal.hubspot_ids = data
      try { fetchStats() } catch (e) {}
      try {
        await fetch('/api/admin/crm/local-deals', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({}, deal)) })
      } catch (e) { console.error('Failed to persist hubspot ids', e) }
    } else {
      deal.hubspot_status = 'error'
      deal.hubspot_error = data.error || 'push failed'
    }
  } catch (e) {
    deal.hubspot_status = 'error'
    deal.hubspot_error = String(e)
  }
}

const isEditMode = ref(false)
const editForm = ref({})

const openEdit = () => {
  if (!selectedDeal.value) return
  isEditMode.value = true
  editForm.value = { ...selectedDeal.value }
}

const cancelEdit = () => {
  isEditMode.value = false
  editForm.value = {}
}

const saveEdit = async () => {
  if (!selectedDeal.value) return
  try {
    const id = selectedDeal.value.id
    const payload = {
      company: editForm.value.company,
      contact: editForm.value.contact,
      email: editForm.value.email,
      phone: editForm.value.phone,
      value: editForm.value.value,
      stage: editForm.value.stage,
    }
    const res = await fetch(`/api/admin/crm/local-deals/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
    const json = await res.json()
    if (res.ok && json.ok && json.record) {
      selectedDeal.value = { ...selectedDeal.value, ...json.record }
      // update baseDeals list
      baseDeals.value = baseDeals.value.map(d => d.id === selectedDeal.value.id ? selectedDeal.value : d)
      isEditMode.value = false
      editForm.value = {}
      try { fetchStats() } catch (e) {}
    } else {
      console.error('Failed to save edit', json)
    }
  } catch (e) { console.error('saveEdit', e) }
}

const fetchQualifiedLeads = async () => {
  try {
    const res = await fetch('/api/admin/crm/leads')
    if (!res.ok) return
    const data = await res.json()
    const incoming = (data.leads || []).map((l, idx) => {
      const q = l.qualification || {}
      const pre = l.booking_prefill || {}
      const contactName = q.contact?.name || pre.name || ''
      const contactPhone = q.contact?.phone || pre.phone || ''
      const vehicle = pre.vehicle || q.vehicle || null
      return {
        id: Date.now() + idx,
        company: pre.service || q.service || 'Website lead',
        contact: contactName || (contactPhone ? `+${contactPhone}` : 'Website visitor'),
        email: q.contact?.email || pre.email || '',
        phone: contactPhone || 'No phone',
        owner: 'AI Sales Ops',
        stage: q.status === 'qualified' ? 'Qualified' : 'New leads',
        priority: q.status === 'qualified' ? 'Hot' : 'Warm',
        value: '—',
        due: pre.timeline || q.timeline || 'TBD',
        nextStep: q.status === 'qualified' ? 'Confirm booking' : 'Request missing info',
        notes: [{ id: Date.now(), author: 'AI', time: l.captured_at || 'Now', text: l.user_text || 'Captured from website conversation' }],
        timeline: [
          { id: Date.now(), title: q.status === 'qualified' ? 'Qualified by AI' : 'AI captured', detail: l.user_text || '', dot: q.status === 'qualified' ? 'bg-emerald-500' : 'bg-amber-500' },
          ...(vehicle ? [{ id: Date.now()+1, title: 'Vehicle', detail: `${vehicle.brand || ''} ${vehicle.model || ''} ${vehicle.year || ''}`, dot: 'bg-brand-500' }] : []),
        ],
        qualification: q,
        vehicle,
        hubspot_status: l.hubspot_status || 'not_synced',
        hubspot_ids: l.hubspot_ids || null,
      }
    })

    if (incoming.length) {
      baseDeals.value = [...incoming, ...baseDeals.value]
    }
  } catch (e) {
    console.error('Failed to load qualified leads', e)
  }
}

const fetchDeals = async () => {
  try {
    const res = await fetch('/api/admin/crm/deals')
    if (!res.ok) return
    const data = await res.json()
    if (data.deals && data.deals.length) {
      // Prepend new deals to baseDeals, filtering out sample duplicates
      const mapped = data.deals.map(d => ({ ...d }))
      baseDeals.value = [...mapped, ...baseDeals.value.filter(d => d.isSample)]
    }
  } catch (e) { console.error('fetchDeals', e) }
}

onMounted(() => {
  fetchDeals()
  fetchChatLogs()
  fetchSessions()
  fetchHubSpotStatus()
  fetchStats()
})

const fetchHubSpotStatus = async () => {
  try {
    const res = await fetch('/api/integrations/hubspot/status')
    if (!res.ok) return
    const data = await res.json()
    useHubSpotData.value = data.connected || false
    if (useHubSpotData.value) await fetchHubSpotDeals()
  } catch (e) {
    console.error('Failed to fetch HubSpot status', e)
  }
}

const fetchHubSpotDeals = async () => {
  try {
    const res = await fetch('/api/integrations/hubspot/deals')
    if (!res.ok) return
    const { data } = await res.json()
    if (!data || !data.results) return
    // map hubspot deals to local deal shape
    const mapped = data.results.map((d) => ({
      id: `hs-deal-${d.id}`,
      company: d.properties && d.properties.dealname ? d.properties.dealname : 'HubSpot deal',
      contact: '',
      email: '',
      phone: '',
      owner: d.properties?.hubspot_owner_id || 'HubSpot',
      stage: d.properties?.dealstage || 'Unknown',
      priority: 'HubSpot',
      value: d.properties?.amount ? `€${d.properties.amount}` : '—',
      due: '-',
      nextStep: '—',
      notes: [],
      timeline: [],
      hubspot_status: 'synced',
      hubspot_ids: { dealId: d.id },
    }))
    // prepend HubSpot deals
    baseDeals.value = [...mapped, ...baseDeals.value.filter(d => !String(d.id).startsWith('hs-deal-'))]
  } catch (e) {
    console.error('Failed to load HubSpot deals', e)
  }
}

const fetchLocalDeals = async () => {
  try {
    const res = await fetch('/api/admin/crm/local-deals')
    if (!res.ok) return
    const { deals } = await res.json()
    if (deals && deals.length) {
      const mapped = deals.map(d => ({ ...d }))
      baseDeals.value = [...mapped, ...baseDeals.value.filter(d => !mapped.find(m => String(m.id) === String(d.id)))]
    }
  } catch (e) { console.error('Failed to load local deals', e) }
}
</script>
