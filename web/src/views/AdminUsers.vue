<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ROLE_LABEL, type Role, api, fmtDate, session } from '../api'

const users = ref<any[]>([])
const departments = ref<{ id: number; name: string }[]>([])
const form = reactive({ open: false, name: '', email: '', role: 'employee' as Role, department_id: '', password: '' })
const resetFor = ref<number | null>(null)
const resetPw = ref('')
const deptName = ref('')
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
  Object.assign(form, { open: false, name: '', email: '', role: 'employee', department_id: '', password: '' })
}, 'User added. They must change the password at first sign-in')
const update = (id: number, patch: Record<string, unknown>) => run(() => api('PATCH', `/admin/users/${id}`, patch), 'Saved')
const resetPassword = (id: number) => run(async () => {
  await api('PATCH', `/admin/users/${id}`, { password: resetPw.value })
  resetFor.value = null
  resetPw.value = ''
}, 'Temporary password set. Share it with the user privately')
const addDept = () => run(async () => {
  await api('POST', '/admin/departments', { name: deptName.value })
  deptName.value = ''
}, 'Department added')
const renameDept = (d: { id: number; name: string }) => {
  const name = prompt('Department name', d.name)
  if (name && name !== d.name) run(() => api('PATCH', `/admin/departments/${d.id}`, { name }), 'Department renamed')
}
</script>

<template>
  <div class="flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 class="text-[28px] leading-[34px] font-medium tracking-[-0.01em]">Users and departments</h1>
      <p class="mt-1 text-ink-2">{{ users.length }} users</p>
    </div>
    <button class="btn-primary" @click="form.open = !form.open">Add user</button>
  </div>
  <p v-if="message" class="mt-3 text-[13px] text-ink-2" role="status">{{ message }}</p>

  <form v-if="form.open" class="card mt-6 p-5 grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end rise" @submit.prevent="create">
    <div><label class="label" for="n">Name</label><input id="n" v-model="form.name" class="input" required /></div>
    <div><label class="label" for="e">Work email</label><input id="e" v-model="form.email" class="input" type="email" required /></div>
    <div><label class="label" for="r">Role</label>
      <select id="r" v-model="form.role" class="input"><option v-for="(label, r) in ROLE_LABEL" :key="r" :value="r">{{ label }}</option></select>
    </div>
    <div><label class="label" for="d">Department</label>
      <select id="d" v-model="form.department_id" class="input"><option value="">None</option><option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name }}</option></select>
    </div>
    <div><label class="label" for="p">Temporary password</label><input id="p" v-model="form.password" class="input" type="text" autocomplete="off" required /></div>
    <button class="btn-primary sm:col-span-2 lg:col-span-5 justify-self-start">Create user</button>
  </form>

  <div class="card mt-6 overflow-x-auto">
    <table class="w-full text-[14px] min-w-[860px]">
      <thead>
        <tr class="text-left text-[12px] text-ink-3 border-b border-line">
          <th class="font-normal px-5 h-10">Name</th>
          <th class="font-normal px-3">Role</th>
          <th class="font-normal px-3">Department</th>
          <th class="font-normal px-3">Added</th>
          <th class="font-normal px-5 text-right">Access</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="u in users" :key="u.id" class="border-b border-line last:border-0" :class="u.active ? '' : 'text-ink-3'">
          <td class="px-5 py-2.5">
            <div class="font-medium">{{ u.name }}</div>
            <div class="text-[12px] text-ink-3">{{ u.email }}</div>
          </td>
          <td class="px-3">
            <select class="input h-8 w-auto" :value="u.role" :disabled="u.id === session.user?.id" :aria-label="`Role for ${u.name}`"
              @change="update(u.id, { role: ($event.target as HTMLSelectElement).value })">
              <option v-for="(label, r) in ROLE_LABEL" :key="r" :value="r">{{ label }}</option>
            </select>
          </td>
          <td class="px-3">
            <select class="input h-8 w-auto" :value="u.department_id ?? ''" :aria-label="`Department for ${u.name}`"
              @change="update(u.id, { department_id: ($event.target as HTMLSelectElement).value || null })">
              <option value="">None</option><option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name }}</option>
            </select>
          </td>
          <td class="px-3 meta">{{ fmtDate(u.created_at) }}</td>
          <td class="px-5 text-right whitespace-nowrap">
            <form v-if="resetFor === u.id" class="inline-flex gap-2" @submit.prevent="resetPassword(u.id)">
              <input v-model="resetPw" class="input h-8 w-[180px]" placeholder="Temporary password" required aria-label="Temporary password" />
              <button class="btn-secondary h-8">Set</button>
            </form>
            <template v-else>
              <button class="btn-quiet h-8 px-2 text-[13px]" @click="resetFor = u.id">Reset password</button>
              <button v-if="u.id !== session.user?.id" class="btn-quiet h-8 px-2 text-[13px]" @click="update(u.id, { active: !u.active })">{{ u.active ? 'Deactivate' : 'Reactivate' }}</button>
            </template>
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <section class="card mt-6 p-5 max-w-[560px]">
    <h2 class="text-[15px] font-medium">Departments</h2>
    <ul class="mt-3 flex flex-col">
      <li v-for="d in departments" :key="d.id" class="h-9 flex items-center justify-between border-t border-line first:border-t-0 text-[14px]">
        {{ d.name }}<button class="btn-quiet h-7 px-2 text-[13px]" @click="renameDept(d)">Rename</button>
      </li>
    </ul>
    <form class="mt-3 flex gap-2" @submit.prevent="addDept">
      <input v-model="deptName" class="input" placeholder="New department" required aria-label="New department" />
      <button class="btn-secondary">Add</button>
    </form>
  </section>
</template>
