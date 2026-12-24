import { ref } from 'vue'
import Calm from '../src/home/OptionCalm.vue'
import Cinema from '../src/home/OptionCinema.vue'
import Story from '../src/home/OptionStory.vue'
import Bento from '../src/home/OptionBento.vue'
import Arch from '../src/home/OptionArch.vue'
import Panorama from '../src/home/OptionPanorama.vue'
import Guide from '../src/home/OptionGuide.vue'
import Sealed from '../src/home/OptionSealed.vue'

export const options = [
  { id: 'calm', name: 'Calm', view: Calm }, { id: 'cinema', name: 'Cinema', view: Cinema },
  { id: 'story', name: 'Story', view: Story }, { id: 'tiles', name: 'Tiles', view: Bento },
  { id: 'arch', name: 'Arch', view: Arch }, { id: 'panorama', name: 'Panorama', view: Panorama },
  { id: 'guide', name: 'Guide', view: Guide }, { id: 'sealed', name: 'Sealed', view: Sealed },
]
// Opens on the newest set
const read = () => { const i = options.findIndex((o) => o.id === location.hash.slice(1)); return i < 0 ? 4 : i }
export const current = ref(read())
addEventListener('hashchange', () => { current.value = read(); scrollTo(0, 0) })
