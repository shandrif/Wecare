import { ref } from 'vue'
import Calm from '../src/home/OptionCalm.vue'
import Cinema from '../src/home/OptionCinema.vue'
import Story from '../src/home/OptionStory.vue'
import Bento from '../src/home/OptionBento.vue'

export const options = [
  { id: 'calm', name: 'Calm', view: Calm }, { id: 'cinema', name: 'Cinema', view: Cinema },
  { id: 'story', name: 'Story', view: Story }, { id: 'tiles', name: 'Tiles', view: Bento },
]
const read = () => Math.max(0, options.findIndex((o) => o.id === location.hash.slice(1)))
export const current = ref(read())
addEventListener('hashchange', () => { current.value = read(); scrollTo(0, 0) })
