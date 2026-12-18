<script setup lang="ts">
// import { getLenkerVolume } from '~/composables/states' // adjust filename if needed

const props = defineProps({
  title: { type: String, default: '' },
  source: { type: String, default: '' }
})

const route = useRoute()

// Using computed ensures it updates if route.path changes
const sourceVolume = computed(() => {
  if (route.path.startsWith('/da')) return ''
  return getLenkerVolume(props.title)
})

const showSourceInfo = computed(() => {
  if (route.path.endsWith('-postil')) return false
  else if (route.path.includes('/da/notes')) return false
  else if (route.path.includes('/uddrag')) return false
  else if (props.source !== undefined) return true
  else return true
})
</script>

<template>
  <UAlert
    v-if="route.path.startsWith('/en')"
    title="Translated by J. N. Lenker (1903)"
    :description="`${sourceVolume}`"
    color="neutral"
    variant="outline"
    :actions="[
      {
        label: 'Check Source',
        to: props.source,
        target: '_blank'
      }
    ]"
    class="my-6"
  />
  <UAlert
    v-if="route.path.startsWith('/da') && showSourceInfo"
    title="Kilde"
    description="Translated by Finn B.Andersen"
    color="neutral"
    variant="outline"
    :actions="[
      {
        label: 'www.lutherdansk.dk',
        to: props.source,
        target: '_blank'
      }
    ]"
    class="my-6"
  />
</template>
