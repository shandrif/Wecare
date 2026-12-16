<script setup lang="ts">
import { pick, t } from '../i18n'
import { onMounted, reactive, ref } from 'vue'
import { ROLE_LABEL, type Role, api, fmtDate, session } from '../api'

const users = ref<any[]>([])
const departments = ref<{ id: number; name: string; name_ar: string | null }[]>([])
const form = reactive({ open: false, name: '', email: '', role: 'employee' as Role, title: '', department_id: '', password: '' })
const TITLES = ['CEO', 'COO', 'CHRO', 'Operations Director']
const resetFor = ref<number | null>(null)
const resetPw = ref('')
const deptName = ref('')
const deptNameAr = ref('')
const message = ref('')

async function load() {
  const [u, m] = await Promise.all([api('GET', '/admin/users'), api('GET', '/meta')])
  users.value = u.users
  departments.value = m.departments
}
onMounted(load)

async function run(fn: () => Promise<unknown>, ok: string) {
  message.value = ''
  try {
    await fn()
    await load()
    message.value = ok
  } catch (e) {
    message.value = (e as Error).message
  }
}

const create = () => run(async () => {
  await api('POST', '/admin/users', { ...form, department_id: form.department_id || null })
  Object.assign(form, { open: false, name: '', email: '', role: 'employee', title: '', department_id: '', password: '' })
}, t('User added. They must change the password at first sign-in'))
const update = (id: number, patch: Record<string, unknown>) => run(() => api('PATCH', `/admin/users/${id}`, patch), t('Saved'))
const resetPassword = (id: number) => run(async () => {
  await api('PATCH', `/admin/users/${id}`, { password: resetPw.value })
  resetFor.value = null
  resetPw.value = ''
}, t('Temporary password set. Share it with the user privately'))
const addDept = () => run(async () => {
  await api('POST', '/admin/departments', { name: deptName.value, name_ar: deptNameAr.value })
  deptName.value = ''
  deptNameAr.value = ''
}, t('Department added'))
const renameDept = (d: { id: number; name: string; name_ar: string | null }) => {
  const name = prompt(t('Department name in English'), d.name)
  if (!name) return
  const nameAr = prompt(t('Department name in Arabic, optional'), d.name_ar ?? '')
  if (nameAr === null) return
  if (name !== d.name || nameAr !== (d.name_ar ?? '')) run(() => api('PATCH', `/admin/departments/${d.id}`, { name, name_ar: nameAr }), t('Department renamed'))
}
</script>

<template>
  <div class="flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">{{ t('Users and departments') }}</h1>
      <p class="mt-1 text-ink-2">{{ t('{n} users', { n: users.length }) }}</p>
    </div>
    <button class="btn-primary" @click="form.open = !form.open">{{ t('Add user') }}</button>
  </div>
  <p v-if="message" class="mt-3 text-[13px] text-ink-2" role="status">{{ message }}</p>

  <form v-if="form.open" class="card mt-6 p-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end rise" @submit.prevent="create">
    <div><label class="label" for="n">{{ t('Name') }}</label><input id="n" v-model="form.name" class="input" required /></div>
    <div><label class="label" for="e">{{ t('Work email') }}</label><input id="e" v-model="form.email" class="input" type="email" dir="ltr" required /></div>
    <div><label class="label" for="r">{{ t('Role') }}</label>
      <select id="r" v-model="form.role" class="input"><option v-for="(label, r) in ROLE_LABEL" :key="r" :value="r">{{ t(label) }}</option></select>
    </div>
    <div v-if="form.role === 'executive'"><label class="label" for="jt">{{ t('Job title') }}</label>
      <input id="jt" v-model="form.title" class="input" list="titles" dir="ltr" maxlength="60" required placeholder="COO" />
    </div>
    <div><label class="label" for="d">{{ t('Department') }}</label>
      <select id="d" v-model="form.department_id" class="input"><option value="">{{ t('None') }}</option><option v-for="d in departments" :key="d.id" :value="d.id">{{ pick(d.name, d.name_ar) }}</option></select>
    </div>
    <div><label class="label" for="p">{{ t('Temporary password') }}</label><input id="p" v-model="form.password" class="input" type="text" dir="ltr" autocomplete="off" required /></div>
    <button class="btn-primary sm:col-span-2 lg:col-span-5 justify-self-start">{{ t('Create user') }}</button>
  </form>

  <datalist id="titles"><option v-for="x in TITLES" :key="x" :value="x" /></datalist>
  <p class="mt-6 text-[13px] text-ink-3 max-w-[48rem]">{{ t('Leadership accounts (CEO, COO, CHRO, Operations Director) appear on the complaint form. They see only complaints sent to them, and nobody else sees those until the leader sends one to a team.') }}</p>

  <div class="card mt-3 overflow-x-auto">
    <table class="w-full text-[14px] min-w-[860px]">
      <thead>
        <tr class="text-start text-[12px] text-ink-3 border-b border-line">
          <th class="font-normal px-5 h-10">{{ t('Name') }}</th>
          <th class="font-normal px-3">{{ t('Role') }}</th>
          <th class="font-normal px-3">{{ t('Department') }}</th>
          <th class="font-normal px-3">{{ t('Added') }}</th>
          <th class="font-normal px-5 text-end">{{ t('Access') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="u in users" :key="u.id" class="border-b border-line last:border-0" :class="u.active ? '' : 'text-ink-3'">
          <td class="px-5 py-2.5">
            <div class="font-medium">{{ u.name }}</div>
            <div class="text-[12px] text-ink-3" dir="ltr">{{ u.email }}</div>
            <input v-if="u.role === 'executive'" class="input h-7 mt-1 w-[180px] text-[13px]" list="titles" dir="ltr" maxlength="60" :value="u.title ?? ''"
              :placeholder="t('Job title')" :aria-label="t('Job title for {name}', { name: u.name })"
              @change="update(u.id, { title: ($event.target as HTMLInputElement).value })" />
          </td>
          <td class="px-3">
            <select class="input h-8 w-auto" :value="u.role" :disabled="u.id === session.user?.id" :aria-label="t('Role for {name}', { name: u.name })"
              @change="update(u.id, { role: ($event.target as HTMLSelectElement).value })">
              <option v-for="(label, r) in ROLE_LABEL" :key="r" :value="r">{{ t(label) }}</option>
            </select>
          </td>
          <td class="px-3">
            <select class="input h-8 w-auto" :value="u.department_id ?? ''" :aria-label="t('Department for {name}', { name: u.name })"
              @change="update(u.id, { department_id: ($event.target as HTMLSelectElement).value || null })">
              <option value="">{{ t('None') }}</option><option v-for="d in departments" :key="d.id" :value="d.id">{{ pick(d.name, d.name_ar) }}</option>
            </select>
          </td>
          <td class="px-3 meta">{{ fmtDate(u.created_at) }}</td>
          <td class="px-5 text-end whitespace-nowrap">
            <form v-if="resetFor === u.id" class="inline-flex gap-2" @submit.prevent="resetPassword(u.id)">
              <input v-model="resetPw" class="input h-8 w-[180px]" :placeholder="t('Temporary password')" dir="ltr" required :aria-label="t('Temporary password')" />
              <button class="btn-secondary h-8">{{ t('Set') }}</button>
            </form>
            <template v-else>
              <button class="btn-quiet h-8 px-2 text-[13px]" @click="resetFor = u.id">{{ t('Reset password') }}</button>
              <button v-if="u.id !== session.user?.id" class="btn-quiet h-8 px-2 text-[13px]" @click="update(u.id, { active: !u.active })">{{ t(u.active ? 'Deactivate' : 'Reactivate') }}</button>
            </template>
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <section class="card mt-6 p-5 max-w-[560px]">
    <h2 class="text-[15px] font-medium">{{ t('Departments') }}</h2>
    <ul class="mt-3 flex flex-col">
      <li v-for="d in departments" :key="d.id" class="h-9 flex items-center justify-between border-t border-line first:border-t-0 text-[14px]">
        <span>{{ d.name }}<span v-if="d.name_ar" class="text-ink-3" lang="ar"> · {{ d.name_ar }}</span></span><button class="btn-quiet h-7 px-2 text-[13px]" @click="renameDept(d)">{{ t('Rename') }}</button>
      </li>
    </ul>
    <form class="mt-3 flex gap-2" @submit.prevent="addDept">
      <input v-model="deptName" class="input" dir="ltr" :placeholder="t('New department')" required :aria-label="t('New department')" />
      <input v-model="deptNameAr" class="input" dir="rtl" lang="ar" :placeholder="t('Arabic name')" :aria-label="t('Arabic name')" />
      <button class="btn-secondary">{{ t('Add') }}</button>
    </form>
  </section>
</template>
